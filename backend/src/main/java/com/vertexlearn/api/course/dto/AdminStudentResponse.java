package com.vertexlearn.api.course.dto;

import com.vertexlearn.api.course.entity.UserAccount;
import java.time.LocalDateTime;

public record AdminStudentResponse(
        Long id,
        String fullName,
        String email,
        boolean enabled,
        LocalDateTime createdAt
) {

    public static AdminStudentResponse from(UserAccount account) {
        return new AdminStudentResponse(
                account.getId(),
                account.getFullName(),
                account.getEmail(),
                account.isEnabled(),
                account.getCreatedAt()
        );
    }
}
