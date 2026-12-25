package com.vertexlearn.api.course.repository;

import com.vertexlearn.api.course.entity.Enrollment;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EnrollmentRepository extends JpaRepository<Enrollment, Long> {

    boolean existsByUser_IdAndCourse_Id(Long userId, Long courseId);

    boolean existsByCourse_Id(Long courseId);

    List<Enrollment> findAllByUser_IdOrderByEnrolledAtDesc(Long userId);

    List<Enrollment> findAllByOrderByEnrolledAtDesc();

    long countByStatus(com.vertexlearn.api.course.entity.EnrollmentStatus status);
}
