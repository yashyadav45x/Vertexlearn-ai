package com.vertexlearn.api.course.dto;

import com.vertexlearn.api.course.entity.Enrollment;
import com.vertexlearn.api.course.entity.EnrollmentStatus;
import java.time.LocalDateTime;

public record EnrollmentResponse(
        Long id,
        Long courseId,
        String courseTitle,
        EnrollmentStatus status,
        LocalDateTime enrolledAt,
        int progressPercent,
        long completedLessons,
        int totalLessons
) {

    public static EnrollmentResponse from(
            Enrollment enrollment,
            int progressPercent,
            long completedLessons,
            int totalLessons
    ) {
        return new EnrollmentResponse(
                enrollment.getId(),
                enrollment.getCourse().getId(),
                enrollment.getCourse().getTitle(),
                enrollment.getStatus(),
                enrollment.getEnrolledAt(),
                progressPercent,
                completedLessons,
                totalLessons
        );
    }
}
