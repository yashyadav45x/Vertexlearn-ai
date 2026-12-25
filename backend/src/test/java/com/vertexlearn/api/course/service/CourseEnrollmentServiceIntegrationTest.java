package com.vertexlearn.api.course.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.vertexlearn.api.course.dto.CourseRequest;
import com.vertexlearn.api.course.dto.CourseResponse;
import com.vertexlearn.api.course.entity.EnrollmentStatus;
import com.vertexlearn.api.course.entity.UserAccount;
import com.vertexlearn.api.course.entity.UserRole;
import com.vertexlearn.api.course.exception.EnrollmentNotFoundException;
import com.vertexlearn.api.course.exception.ResourceConflictException;
import com.vertexlearn.api.course.repository.CategoryRepository;
import com.vertexlearn.api.course.repository.UserAccountRepository;
import jakarta.persistence.EntityManager;
import java.math.BigDecimal;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:course-enrollment-test;MODE=MySQL;DB_CLOSE_DELAY=-1",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "app.admin.email=",
        "app.admin.password=",
        "app.jwt.secret=test-jwt-secret-0123456789-0123456789"
})
class CourseEnrollmentServiceIntegrationTest {

    @Autowired
    private CourseService courseService;

    @Autowired
    private EnrollmentService enrollmentService;

    @Autowired
    private CategoryRepository categoryRepository;

    @Autowired
    private UserAccountRepository userAccountRepository;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private EntityManager entityManager;

    @Test
    void courseCurriculumUpdatesAreSafeAndEnrollmentProgressIsOwnedAndIdempotent() {
        Long categoryId = categoryRepository.findBySlug("programming-software-development")
                .orElseThrow()
                .getId();
        CourseResponse created = courseService.createCourse(courseRequest(
                "Integration Course",
                "integration-course",
                categoryId,
                "First lesson"
        ));
        CourseResponse metadataUpdate = courseService.updateCourse(
                created.id(),
                courseRequest("Renamed Integration Course", "integration-course", categoryId, "First lesson")
        );
        assertThat(metadataUpdate.title()).isEqualTo("Renamed Integration Course");
        assertThat(metadataUpdate.categoryId()).isEqualTo(categoryId);
        Long lessonId = metadataUpdate.modules().get(0).lessons().get(0).id();

        UserAccount student = userAccountRepository.save(new UserAccount(
                "Integration Student",
                "integration-student@example.test",
                "test-hash",
                UserRole.STUDENT,
                true
        ));
        var enrollment = enrollmentService.enroll(student.getId(), created.id());

        assertThatThrownBy(() -> enrollmentService.enroll(student.getId(), created.id()))
                .isInstanceOf(ResourceConflictException.class);
        assertThatThrownBy(() -> courseService.updateCourse(
                created.id(),
                courseRequest("Renamed Integration Course", "integration-course", categoryId, "Changed lesson")
        )).isInstanceOf(ResourceConflictException.class);
        assertThatThrownBy(() -> courseService.deleteCourse(created.id()))
                .isInstanceOf(ResourceConflictException.class);
        assertThatThrownBy(() -> enrollmentService.getCurriculum(student.getId() + 1, enrollment.id()))
                .isInstanceOf(EnrollmentNotFoundException.class);

        var curriculumBefore = enrollmentService.getCurriculum(student.getId(), enrollment.id());
        assertThat(curriculumBefore.modules().get(0).lessons().get(0).completed()).isFalse();

        var progress = enrollmentService.completeLesson(student.getId(), enrollment.id(), lessonId);
        assertThat(progress.progressPercent()).isEqualTo(100);
        assertThat(progress.status()).isEqualTo(EnrollmentStatus.COMPLETED);
        var curriculumAfter = enrollmentService.getCurriculum(student.getId(), enrollment.id());
        assertThat(curriculumAfter.modules().get(0).lessons().get(0).completed()).isTrue();
        var repeatedCompletion = enrollmentService.completeLesson(student.getId(), enrollment.id(), lessonId);
        assertThat(repeatedCompletion.progressPercent()).isEqualTo(100);

        jdbcTemplate.update(
                "UPDATE enrollments SET status = 'CANCELLED' WHERE id = ?",
                enrollment.id()
        );
        entityManager.clear();
        assertThatThrownBy(() -> enrollmentService.completeLesson(student.getId(), enrollment.id(), lessonId))
                .isInstanceOf(ResourceConflictException.class);
    }

    private CourseRequest courseRequest(
            String title,
            String slug,
            Long categoryId,
            String lessonTitle
    ) {
        return new CourseRequest(
                title,
                slug,
                "A course used to verify service behavior.",
                "One module and one lesson.",
                categoryId,
                "VertexLearn Team",
                "Beginner",
                30,
                "/assets/course-placeholder.svg",
                new BigDecimal("0.00"),
                "INR",
                true,
                List.of(new CourseRequest.ModuleRequest(
                        "Module One",
                        "Module description",
                        1,
                        List.of(new CourseRequest.LessonRequest(
                                lessonTitle,
                                "Lesson description",
                                "Lesson contents",
                                30,
                                1
                        ))
                )),
                null,
                null
        );
    }
}
