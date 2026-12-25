package com.vertexlearn.api.auth;

import com.vertexlearn.api.course.entity.UserAccount;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.stereotype.Service;

@Service
public class JwtTokenService {

    private final JwtEncoder jwtEncoder;
    private final Duration accessTokenTtl;

    public JwtTokenService(
            JwtEncoder jwtEncoder,
            @Value("${app.jwt.access-token-ttl-seconds:900}") long accessTokenTtlSeconds
    ) {
        if (accessTokenTtlSeconds < 60 || accessTokenTtlSeconds > 86_400) {
            throw new IllegalArgumentException("JWT access-token TTL must be between 60 and 86400 seconds.");
        }
        this.jwtEncoder = jwtEncoder;
        this.accessTokenTtl = Duration.ofSeconds(accessTokenTtlSeconds);
    }

    public IssuedToken issue(UserAccount account) {
        Instant issuedAt = Instant.now();
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .subject(account.getEmail())
                .issuedAt(issuedAt)
                .expiresAt(issuedAt.plus(accessTokenTtl))
                .claim("userId", account.getId())
                .claim("roles", List.of(account.getRole().name()))
                .build();
        String encodedToken = jwtEncoder.encode(JwtEncoderParameters.from(
                JwsHeader.with(MacAlgorithm.HS256).build(),
                claims
        )).getTokenValue();
        return new IssuedToken(encodedToken, accessTokenTtl.toSeconds());
    }

    public record IssuedToken(String value, long expiresInSeconds) {
    }
}
