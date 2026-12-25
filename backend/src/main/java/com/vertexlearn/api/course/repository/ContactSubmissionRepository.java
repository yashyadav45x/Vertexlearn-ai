package com.vertexlearn.api.course.repository;

import com.vertexlearn.api.course.entity.ContactSubmission;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ContactSubmissionRepository extends JpaRepository<ContactSubmission, Long> {

    List<ContactSubmission> findAllByOrderByCreatedAtDesc();

    long countByStatus(String status);
}
