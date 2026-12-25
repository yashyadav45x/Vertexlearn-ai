package com.vertexlearn.api.course.dto;

import com.vertexlearn.api.course.entity.ContactSubmission;
import java.time.LocalDateTime;

public record ContactSubmissionResponse(
        Long id,
        String name,
        String email,
        String subject,
        String message,
        String status,
        LocalDateTime createdAt
) {

    public static ContactSubmissionResponse from(ContactSubmission submission) {
        return new ContactSubmissionResponse(
                submission.getId(),
                submission.getName(),
                submission.getEmail(),
                submission.getSubject(),
                submission.getMessage(),
                submission.getStatus(),
                submission.getCreatedAt()
        );
    }
}
