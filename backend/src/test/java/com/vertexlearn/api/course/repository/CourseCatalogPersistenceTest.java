package com.vertexlearn.api.course.repository;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.vertexlearn.api.course.entity.Course;
import java.util.Set;
import java.util.stream.Collectors;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.jdbc.AutoConfigureTestDatabase;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;

@DataJpaTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:vertexlearn-test;MODE=MySQL;DB_CLOSE_DELAY=-1;DATABASE_TO_LOWER=TRUE",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.datasource.driver-class-name=org.h2.Driver"
})
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
class CourseCatalogPersistenceTest {

    @Autowired
    private CategoryRepository categoryRepository;

    @Autowired
    private CourseRepository courseRepository;

    @Autowired
    private CourseModuleRepository courseModuleRepository;

    @Autowired
    private LessonRepository lessonRepository;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Test
    void migrationsSeedAllCoursesWithCategoriesAndLearningOutlines() {
        assertThat(categoryRepository.count()).isEqualTo(6);
        assertThat(courseRepository.count()).isEqualTo(21);
        assertThat(courseRepository.findAllByPublishedTrueOrderByTitleAsc()).hasSize(21);
        assertThat(courseModuleRepository.count()).isEqualTo(42);
        assertThat(lessonRepository.count()).isEqualTo(84);
        assertThat(jdbcTemplate.queryForObject(
                "SELECT COUNT(DISTINCT course_id) FROM course_modules",
                Long.class
        )).isEqualTo(21L);
        assertThat(jdbcTemplate.queryForObject(
                "SELECT COUNT(DISTINCT module_id) FROM lessons",
                Long.class
        )).isEqualTo(42L);
        assertThat(courseRepository.findAll().stream().map(Course::getSlug).collect(Collectors.toSet()))
                .isEqualTo(Set.of(
                        "core-java",
                        "advanced-java",
                        "python-programming",
                        "c-cpp-programming",
                        "data-structures-algorithms",
                        "html-css-javascript",
                        "react-js",
                        "java-full-stack-development",
                        "spring-boot-rest-apis",
                        "flutter-app-development",
                        "sql-mysql",
                        "advanced-excel",
                        "power-bi",
                        "python-data-analytics",
                        "cybersecurity-fundamentals",
                        "ethical-hacking-fundamentals",
                        "computer-networking",
                        "aws-cloud-fundamentals",
                        "git-github",
                        "ai-machine-learning",
                        "generative-ai-fundamentals"
                ));

        Course course = courseRepository.findAllByPublishedTrueOrderByTitleAsc().get(0);
        assertThat(course.getCategory()).isNotBlank();
        assertThat(course.getSlug()).isNotBlank();
        assertThat(course.getSyllabus())
                .contains("Learning outcomes")
                .doesNotContain("Sample syllabus", "Replace this starter outline");
        assertThat(course.getInstructorName()).isNotBlank();
        assertThat(course.getDurationMinutes()).isPositive();
        assertThat(course.getPrice()).isZero();
        assertThat(course.getCurrencyCode()).isEqualTo("INR");
        assertThat(course.getThumbnailUrl()).isEqualTo("/assets/course-placeholder.svg");
        assertThat(course.getModules()).hasSize(2);
        assertThat(course.getModules().stream()
                .flatMap(module -> module.getLessons().stream())
                .map(lesson -> lesson.getContent()))
                .allMatch(content -> content.contains("Course focus"))
                .noneMatch(content -> content.startsWith("Starter lesson outline"));
    }

    @Test
    void databasePreventsDuplicateEnrollmentsForTheSameStudentAndCourse() {
        jdbcTemplate.update(
                "INSERT INTO users (full_name, email, password_hash, user_role) VALUES (?, ?, ?, ?)",
                "Test Student",
                "student@example.test",
                "test-hash",
                "STUDENT"
        );
        Long userId = jdbcTemplate.queryForObject(
                "SELECT id FROM users WHERE email = ?",
                Long.class,
                "student@example.test"
        );
        Long courseId = jdbcTemplate.queryForObject(
                "SELECT id FROM courses WHERE slug = ?",
                Long.class,
                "core-java"
        );

        jdbcTemplate.update(
                "INSERT INTO enrollments (user_id, course_id, status) VALUES (?, ?, ?)",
                userId,
                courseId,
                "ACTIVE"
        );

        assertThatThrownBy(() -> jdbcTemplate.update(
                "INSERT INTO enrollments (user_id, course_id, status) VALUES (?, ?, ?)",
                userId,
                courseId,
                "ACTIVE"
        )).isInstanceOf(DataIntegrityViolationException.class);
    }
}
