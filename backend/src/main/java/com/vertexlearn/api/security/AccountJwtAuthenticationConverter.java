package com.vertexlearn.api.security;

import org.springframework.core.convert.converter.Converter;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.stereotype.Component;

@Component
public class AccountJwtAuthenticationConverter implements Converter<Jwt, AbstractAuthenticationToken> {

    private final DatabaseUserDetailsService userDetailsService;

    public AccountJwtAuthenticationConverter(DatabaseUserDetailsService userDetailsService) {
        this.userDetailsService = userDetailsService;
    }

    @Override
    public AbstractAuthenticationToken convert(Jwt jwt) {
        AccountUserDetails user = (AccountUserDetails) userDetailsService.loadUserByUsername(jwt.getSubject());
        if (!user.isEnabled()) {
            throw new BadCredentialsException("Account is disabled.");
        }
        Authentication authentication = UsernamePasswordAuthenticationToken.authenticated(
                user,
                jwt,
                user.getAuthorities()
        );
        return (AbstractAuthenticationToken) authentication;
    }
}
