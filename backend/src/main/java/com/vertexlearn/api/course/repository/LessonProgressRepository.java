package com.vertexlearn.api.course.repository;

import com.vertexlearn.api.course.entity.LessonProgress;
import java.util.Set;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface LessonProgressRepository extends JpaRepository<LessonProgress, Long> {

    boolean existsByEnrollment_IdAndLesson_Id(Long enrollmentId, Long lessonId);

    long countByEnrollment_IdAndCompletedTrue(Long enrollmentId);

    long countByCompletedTrue();

    @Query("""
            select progress.lesson.id
            from LessonProgress progress
            where progress.enrollment.id = :enrollmentId
              and progress.completed = true
            """)
    Set<Long> findCompletedLessonIdsByEnrollmentId(@Param("enrollmentId") Long enrollmentId);
}
