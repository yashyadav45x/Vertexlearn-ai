package com.vertexlearn.api.auth;

import com.vertexlearn.api.auth.dto.AuthUserResponse;
import com.vertexlearn.api.auth.dto.LoginRequest;
import com.vertexlearn.api.auth.dto.RegisterRequest;
import com.vertexlearn.api.auth.dto.UpdateProfileRequest;
import com.vertexlearn.api.course.entity.UserAccount;
import com.vertexlearn.api.security.AccountUserDetails;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.logout.SecurityContextLogoutHandler;
import org.springframework.security.web.authentication.session.SessionAuthenticationStrategy;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final JwtTokenService jwtTokenService;
    private final AuthenticationManager authenticationManager;
    private final SecurityContextRepository securityContextRepository;
    private final SessionAuthenticationStrategy sessionAuthenticationStrategy;

    public AuthController(
            AuthService authService,
            JwtTokenService jwtTokenService,
            AuthenticationManager authenticationManager,
            SecurityContextRepository securityContextRepository,
            SessionAuthenticationStrategy sessionAuthenticationStrategy
    ) {
        this.authService = authService;
        this.jwtTokenService = jwtTokenService;
        this.authenticationManager = authenticationManager;
        this.securityContextRepository = securityContextRepository;
        this.sessionAuthenticationStrategy = sessionAuthenticationStrategy;
    }

    @GetMapping("/csrf")
    public CsrfResponse csrf(CsrfToken token) {
        return new CsrfResponse(token.getToken(), token.getHeaderName());
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthUserResponse register(@Valid @RequestBody RegisterRequest request) {
        return AuthUserResponse.from(authService.register(request));
    }

    @PostMapping("/login")
    public AuthUserResponse login(
            @Valid @RequestBody LoginRequest request,
            HttpServletRequest servletRequest,
            HttpServletResponse servletResponse
    ) {
        Authentication authentication = authenticationManager.authenticate(
                UsernamePasswordAuthenticationToken.unauthenticated(
                        AuthService.normalizeEmail(request.email()),
                        request.password()
                )
        );
        sessionAuthenticationStrategy.onAuthentication(authentication, servletRequest, servletResponse);
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(authentication);
        SecurityContextHolder.setContext(context);
        securityContextRepository.saveContext(context, servletRequest, servletResponse);

        AccountUserDetails userDetails = (AccountUserDetails) authentication.getPrincipal();
        JwtTokenService.IssuedToken token = jwtTokenService.issue(userDetails.getAccount());
        return AuthUserResponse.withToken(
                userDetails.getAccount(),
                token.value(),
                token.expiresInSeconds()
        );
    }

    @GetMapping("/me")
    public AuthUserResponse currentUser(Authentication authentication) {
        AccountUserDetails userDetails = (AccountUserDetails) authentication.getPrincipal();
        return AuthUserResponse.from(userDetails.getAccount());
    }

    @GetMapping("/token")
    public AuthUserResponse refreshToken(Authentication authentication) {
        AccountUserDetails userDetails = (AccountUserDetails) authentication.getPrincipal();
        if (!userDetails.isEnabled()) {
            throw new BadCredentialsException("Account is disabled.");
        }
        JwtTokenService.IssuedToken token = jwtTokenService.issue(userDetails.getAccount());
        return AuthUserResponse.withToken(
                userDetails.getAccount(),
                token.value(),
                token.expiresInSeconds()
        );
    }

    @PutMapping("/me")
    public AuthUserResponse updateProfile(
            Authentication authentication,
            @Valid @RequestBody UpdateProfileRequest request
    ) {
        AccountUserDetails userDetails = (AccountUserDetails) authentication.getPrincipal();
        return AuthUserResponse.from(authService.updateProfile(
                userDetails.getAccount().getId(),
                request.fullName()
        ));
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(
            HttpServletRequest request,
            HttpServletResponse response,
            Authentication authentication
    ) {
        new SecurityContextLogoutHandler().logout(request, response, authentication);
    }

    public record CsrfResponse(String token, String headerName) {
    }
}
