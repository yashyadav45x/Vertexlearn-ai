package com.vertexlearn.api.auth.dto;

import com.vertexlearn.api.course.entity.UserAccount;
import com.vertexlearn.api.course.entity.UserRole;

public record AuthUserResponse(
        Long id,
        String fullName,
        String email,
        UserRole role,
        String accessToken,
        String tokenType,
        long expiresIn
) {

    public static AuthUserResponse from(UserAccount account) {
        return new AuthUserResponse(
                account.getId(),
                account.getFullName(),
                account.getEmail(),
                account.getRole(),
                null,
                null,
                0
        );
    }

    public static AuthUserResponse withToken(
            UserAccount account,
            String accessToken,
            long expiresIn
    ) {
        return new AuthUserResponse(
                account.getId(),
                account.getFullName(),
                account.getEmail(),
                account.getRole(),
                accessToken,
                "Bearer",
                expiresIn
        );
    }
}
