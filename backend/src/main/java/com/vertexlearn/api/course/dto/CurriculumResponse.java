package com.vertexlearn.api.course.dto;

import com.vertexlearn.api.course.entity.Course;
import java.util.List;
import java.util.Set;

public record CurriculumResponse(Long enrollmentId, Long courseId, String courseTitle, List<Module> modules) {

    public static CurriculumResponse from(Long enrollmentId, Course course) {
        return from(enrollmentId, course, Set.of());
    }

    public static CurriculumResponse from(Long enrollmentId, Course course, Set<Long> completedLessonIds) {
        return new CurriculumResponse(
                enrollmentId,
                course.getId(),
                course.getTitle(),
                course.getModules().stream().map(module ->
                        new Module(module.getId(), module.getTitle(), module.getDescription(),
                                module.getSequenceNumber(), module.getLessons().stream().map(lesson ->
                                        new Lesson(lesson.getId(), lesson.getTitle(), lesson.getDescription(),
                                                lesson.getContent(), lesson.getDurationMinutes(),
                                                lesson.getSequenceNumber(),
                                                completedLessonIds.contains(lesson.getId()))
                                ).toList())
                ).toList()
        );
    }

    public record Module(
            Long id,
            String title,
            String description,
            int sequenceNumber,
            List<Lesson> lessons
    ) {
    }

    public record Lesson(
            Long id,
            String title,
            String description,
            String content,
            int durationMinutes,
            int sequenceNumber,
            boolean completed
    ) {
    }
}
