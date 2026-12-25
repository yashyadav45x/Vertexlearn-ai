package com.vertexlearn.api.course.service;

import com.vertexlearn.api.course.dto.AdminStatisticsResponse;
import com.vertexlearn.api.course.dto.AdminStudentResponse;
import com.vertexlearn.api.course.entity.EnrollmentStatus;
import com.vertexlearn.api.course.entity.UserAccount;
import com.vertexlearn.api.course.entity.UserRole;
import com.vertexlearn.api.course.exception.EnrollmentNotFoundException;
import com.vertexlearn.api.course.exception.ResourceConflictException;
import com.vertexlearn.api.course.repository.CategoryRepository;
import com.vertexlearn.api.course.repository.ContactSubmissionRepository;
import com.vertexlearn.api.course.repository.CourseRepository;
import com.vertexlearn.api.course.repository.EnrollmentRepository;
import com.vertexlearn.api.course.repository.LessonProgressRepository;
import com.vertexlearn.api.course.repository.UserAccountRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class AdminWorkspaceService {

    private final UserAccountRepository userAccountRepository;
    private final CourseRepository courseRepository;
    private final CategoryRepository categoryRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final LessonProgressRepository lessonProgressRepository;
    private final ContactSubmissionRepository contactSubmissionRepository;

    public AdminWorkspaceService(
            UserAccountRepository userAccountRepository,
            CourseRepository courseRepository,
            CategoryRepository categoryRepository,
            EnrollmentRepository enrollmentRepository,
            LessonProgressRepository lessonProgressRepository,
            ContactSubmissionRepository contactSubmissionRepository
    ) {
        this.userAccountRepository = userAccountRepository;
        this.courseRepository = courseRepository;
        this.categoryRepository = categoryRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.lessonProgressRepository = lessonProgressRepository;
        this.contactSubmissionRepository = contactSubmissionRepository;
    }

    public List<AdminStudentResponse> getStudents() {
        return userAccountRepository.findAllByRoleOrderByCreatedAtDesc(UserRole.STUDENT)
                .stream()
                .map(AdminStudentResponse::from)
                .toList();
    }

    @Transactional
    public AdminStudentResponse setStudentEnabled(Long id, boolean enabled) {
        UserAccount student = userAccountRepository.findById(id)
                .orElseThrow(EnrollmentNotFoundException::new);
        if (student.getRole() != UserRole.STUDENT) {
            throw new ResourceConflictException("Only student accounts can be managed here.");
        }
        student.setEnabled(enabled);
        return AdminStudentResponse.from(student);
    }

    public AdminStatisticsResponse getStatistics() {
        return new AdminStatisticsResponse(
                userAccountRepository.countByRole(UserRole.STUDENT),
                userAccountRepository.countByRoleAndEnabledTrue(UserRole.STUDENT),
                userAccountRepository.countByRoleAndEnabledFalse(UserRole.STUDENT),
                courseRepository.count(),
                courseRepository.countByPublishedTrue(),
                categoryRepository.countByActiveTrue(),
                enrollmentRepository.count(),
                enrollmentRepository.countByStatus(EnrollmentStatus.ACTIVE),
                enrollmentRepository.countByStatus(EnrollmentStatus.COMPLETED),
                lessonProgressRepository.countByCompletedTrue(),
                contactSubmissionRepository.countByStatus("NEW")
        );
    }
}
