package com.vertexlearn.api.course.dto;

import com.vertexlearn.api.course.entity.Enrollment;
import java.time.LocalDateTime;

public record AdminEnrollmentResponse(
        Long id,
        Long studentId,
        String studentName,
        String studentEmail,
        Long courseId,
        String courseTitle,
        String status,
        LocalDateTime enrolledAt,
        LocalDateTime completedAt,
        int progressPercent
) {

    public static AdminEnrollmentResponse from(Enrollment enrollment, int progressPercent) {
        return new AdminEnrollmentResponse(
                enrollment.getId(),
                enrollment.getUser().getId(),
                enrollment.getUser().getFullName(),
                enrollment.getUser().getEmail(),
                enrollment.getCourse().getId(),
                enrollment.getCourse().getTitle(),
                enrollment.getStatus().name(),
                enrollment.getEnrolledAt(),
                enrollment.getCompletedAt(),
                progressPercent
        );
    }
}
