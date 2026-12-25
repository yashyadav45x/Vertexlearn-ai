package com.vertexlearn.api.course.dto;

public record AdminStatisticsResponse(
        long totalStudents,
        long activeStudents,
        long disabledStudents,
        long totalCourses,
        long publishedCourses,
        long activeCategories,
        long totalEnrollments,
        long activeEnrollments,
        long completedEnrollments,
        long completedLessons,
        long newContactSubmissions
) {
}
