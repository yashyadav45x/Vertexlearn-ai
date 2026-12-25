package com.vertexlearn.api.course.dto;

import com.vertexlearn.api.course.entity.Course;
import java.math.BigDecimal;
import java.util.List;

public record CourseResponse(
        Long id,
        String title,
        String description,
        String category,
        String level,
        String slug,
        String syllabus,
        Long categoryId,
        String categorySlug,
        String instructorName,
        int durationMinutes,
        String thumbnailUrl,
        BigDecimal price,
        String currencyCode,
        boolean published,
        List<ModuleResponse> modules,
        String videoUrl,
        Integer videoDurationMinutes
) {

    public CourseResponse(Long id, String title, String description, String category, String level) {
        this(id, title, description, category, level, null, null, null, null, null, 0,
                null, null, null, false, List.of(), null, null);
    }

    public static CourseResponse from(Course course) {
        return new CourseResponse(
                course.getId(),
                course.getTitle(),
                course.getDescription(),
                course.getCategory(),
                course.getLevel(),
                course.getSlug(),
                course.getSyllabus(),
                course.getCategoryEntity().getId(),
                course.getCategoryEntity().getSlug(),
                course.getInstructorName(),
                course.getDurationMinutes(),
                course.getThumbnailUrl(),
                course.getPrice(),
                course.getCurrencyCode(),
                course.isPublished(),
                course.getModules().stream().map(ModuleResponse::from).toList(),
                course.getVideoUrl(),
                course.getVideoDurationMinutes()
        );
    }

    public record ModuleResponse(
            Long id,
            String title,
            String description,
            int sequenceNumber,
            List<LessonResponse> lessons
    ) {
        private static ModuleResponse from(com.vertexlearn.api.course.entity.CourseModule module) {
            return new ModuleResponse(
                    module.getId(),
                    module.getTitle(),
                    module.getDescription(),
                    module.getSequenceNumber(),
                    module.getLessons().stream().map(LessonResponse::from).toList()
            );
        }
    }

    public record LessonResponse(
            Long id,
            String title,
            String description,
            int durationMinutes,
            int sequenceNumber
    ) {
        private static LessonResponse from(com.vertexlearn.api.course.entity.Lesson lesson) {
            return new LessonResponse(
                    lesson.getId(),
                    lesson.getTitle(),
                    lesson.getDescription(),
                    lesson.getDurationMinutes(),
                    lesson.getSequenceNumber()
            );
        }
    }
}
