package com.vertexlearn.api.course.repository;

import com.vertexlearn.api.course.entity.Lesson;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface LessonRepository extends JpaRepository<Lesson, Long> {

    Optional<Lesson> findByIdAndModule_Course_Id(Long lessonId, Long courseId);
}
