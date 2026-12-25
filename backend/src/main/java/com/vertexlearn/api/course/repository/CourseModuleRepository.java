package com.vertexlearn.api.course.repository;

import com.vertexlearn.api.course.entity.CourseModule;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CourseModuleRepository extends JpaRepository<CourseModule, Long> {
}
