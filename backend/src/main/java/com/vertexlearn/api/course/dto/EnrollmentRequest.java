package com.vertexlearn.api.course.dto;

import jakarta.validation.constraints.NotNull;

public record EnrollmentRequest(@NotNull Long courseId) {
}
