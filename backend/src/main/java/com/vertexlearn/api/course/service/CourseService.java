package com.vertexlearn.api.course.service;

import com.vertexlearn.api.course.dto.CourseResponse;
import com.vertexlearn.api.course.dto.CourseRequest;
import com.vertexlearn.api.course.entity.Category;
import com.vertexlearn.api.course.entity.Course;
import com.vertexlearn.api.course.entity.CourseModule;
import com.vertexlearn.api.course.entity.Lesson;
import com.vertexlearn.api.course.exception.CourseNotFoundException;
import com.vertexlearn.api.course.exception.CategoryNotFoundException;
import com.vertexlearn.api.course.exception.ResourceConflictException;
import com.vertexlearn.api.course.repository.CategoryRepository;
import com.vertexlearn.api.course.repository.CourseRepository;
import com.vertexlearn.api.course.repository.EnrollmentRepository;
import java.util.Comparator;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class CourseService {

    private final CourseRepository courseRepository;
    private final CategoryRepository categoryRepository;
    private final EnrollmentRepository enrollmentRepository;

    public CourseService(
            CourseRepository courseRepository,
            CategoryRepository categoryRepository,
            EnrollmentRepository enrollmentRepository
    ) {
        this.courseRepository = courseRepository;
        this.categoryRepository = categoryRepository;
        this.enrollmentRepository = enrollmentRepository;
    }

    public List<CourseResponse> getPublishedCourses() {
        return getPublishedCourses(null, null, null);
    }

    public List<CourseResponse> getPublishedCourses(String search, String categorySlug, String level) {
        return courseRepository.searchPublished(normalize(search), normalize(categorySlug), normalize(level))
                .stream()
                .map(CourseResponse::from)
                .toList();
    }

    public CourseResponse getPublishedCourse(Long courseId) {
        Course course = courseRepository.findByIdAndPublishedTrue(courseId)
                .orElseThrow(() -> new CourseNotFoundException(courseId));
        return CourseResponse.from(course);
    }

    public List<CourseResponse> getAllCourses() {
        return courseRepository.findAllByOrderByTitleAsc().stream()
                .map(CourseResponse::from)
                .toList();
    }

    public AdminCourseDetailResponse getAdminCourse(Long courseId) {
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new CourseNotFoundException(courseId));
        return AdminCourseDetailResponse.from(course);
    }

    public record AdminCourseDetailResponse(
            Long id,
            String title,
            String slug,
            String description,
            String syllabus,
            Long categoryId,
            String categorySlug,
            String category,
            String instructorName,
            String level,
            int durationMinutes,
            String thumbnailUrl,
            String videoUrl,
            Integer videoDurationMinutes,
            java.math.BigDecimal price,
            String currencyCode,
            boolean published,
            List<AdminModuleResponse> modules
    ) {
        static AdminCourseDetailResponse from(Course course) {
            return new AdminCourseDetailResponse(
                    course.getId(),
                    course.getTitle(),
                    course.getSlug(),
                    course.getDescription(),
                    course.getSyllabus(),
                    course.getCategoryEntity().getId(),
                    course.getCategoryEntity().getSlug(),
                    course.getCategory(),
                    course.getInstructorName(),
                    course.getLevel(),
                    course.getDurationMinutes(),
                    course.getThumbnailUrl(),
                    course.getVideoUrl(),
                    course.getVideoDurationMinutes(),
                    course.getPrice(),
                    course.getCurrencyCode(),
                    course.isPublished(),
                    course.getModules().stream().map(AdminModuleResponse::from).toList()
            );
        }
    }

    public record AdminModuleResponse(
            Long id,
            String title,
            String description,
            int sequenceNumber,
            List<AdminLessonResponse> lessons
    ) {
        static AdminModuleResponse from(CourseModule module) {
            return new AdminModuleResponse(
                    module.getId(),
                    module.getTitle(),
                    module.getDescription(),
                    module.getSequenceNumber(),
                    module.getLessons().stream().map(AdminLessonResponse::from).toList()
            );
        }
    }

    public record AdminLessonResponse(
            Long id,
            String title,
            String description,
            String content,
            int durationMinutes,
            int sequenceNumber
    ) {
        static AdminLessonResponse from(Lesson lesson) {
            return new AdminLessonResponse(
                    lesson.getId(),
                    lesson.getTitle(),
                    lesson.getDescription(),
                    lesson.getContent(),
                    lesson.getDurationMinutes(),
                    lesson.getSequenceNumber()
            );
        }
    }

    @Transactional
    public CourseResponse createCourse(CourseRequest request) {
        if (courseRepository.existsBySlug(request.slug())) {
            throw new ResourceConflictException("A course with this slug already exists.");
        }
        Category category = categoryRepository.findById(request.categoryId())
                .orElseThrow(() -> new CategoryNotFoundException(request.categoryId()));
        Course course = new Course(
                request.title().trim(),
                request.slug(),
                request.description().trim(),
                request.syllabus().trim(),
                category,
                request.instructorName().trim(),
                request.level(),
                request.durationMinutes(),
                request.thumbnailUrl().trim(),
                normalize(request.videoUrl()),
                request.videoDurationMinutes(),
                request.price(),
                request.currencyCode(),
                request.published()
        );
        course.replaceModules(toModules(request.modules()));
        return CourseResponse.from(courseRepository.save(course));
    }

    @Transactional
    public CourseResponse updateCourse(Long courseId, CourseRequest request) {
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new CourseNotFoundException(courseId));
        if (!course.getSlug().equals(request.slug()) && courseRepository.existsBySlug(request.slug())) {
            throw new ResourceConflictException("A course with this slug already exists.");
        }
        Category category = categoryRepository.findById(request.categoryId())
                .orElseThrow(() -> new CategoryNotFoundException(request.categoryId()));
        boolean hasEnrollments = enrollmentRepository.existsByCourse_Id(courseId);
        if (hasEnrollments && !matchesCurriculum(course, request.modules())) {
            throw new ResourceConflictException(
                    "Course lessons cannot be changed while students are enrolled."
            );
        }
        course.update(
                request.title().trim(),
                request.slug(),
                request.description().trim(),
                request.syllabus().trim(),
                category,
                request.instructorName().trim(),
                request.level(),
                request.durationMinutes(),
                request.thumbnailUrl().trim(),
                normalize(request.videoUrl()),
                request.videoDurationMinutes(),
                request.price(),
                request.currencyCode()
        );
        course.setPublished(request.published());
        if (!hasEnrollments) {
            course.replaceModules(List.of());
            courseRepository.flush();
            course.replaceModules(toModules(request.modules()));
        }
        return CourseResponse.from(courseRepository.save(course));
    }

    @Transactional
    public void deleteCourse(Long courseId) {
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new CourseNotFoundException(courseId));
        if (enrollmentRepository.existsByCourse_Id(courseId)) {
            throw new ResourceConflictException("A course with student enrollments cannot be deleted.");
        }
        courseRepository.delete(course);
    }

    @Transactional
    public CourseResponse setPublished(Long courseId, boolean published) {
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new CourseNotFoundException(courseId));
        course.setPublished(published);
        return CourseResponse.from(courseRepository.save(course));
    }

    private List<CourseModule> toModules(List<CourseRequest.ModuleRequest> moduleRequests) {
        return moduleRequests.stream().map(moduleRequest -> {
            CourseModule module = new CourseModule(
                    moduleRequest.title().trim(),
                    moduleRequest.description().trim(),
                    moduleRequest.sequenceNumber()
            );
            List<Lesson> lessons = moduleRequest.lessons().stream()
                    .map(lessonRequest -> new Lesson(
                            lessonRequest.title().trim(),
                            lessonRequest.description().trim(),
                            lessonRequest.content().trim(),
                            lessonRequest.durationMinutes(),
                            lessonRequest.sequenceNumber()
                    ))
                    .toList();
            module.replaceLessons(lessons);
            return module;
        }).toList();
    }

    private String normalize(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private boolean matchesCurriculum(
            Course course,
            List<CourseRequest.ModuleRequest> requestedModules
    ) {
        List<CourseModule> existingModules = course.getModules().stream()
                .sorted(Comparator.comparingInt(CourseModule::getSequenceNumber))
                .toList();
        List<CourseRequest.ModuleRequest> sortedRequests = requestedModules.stream()
                .sorted(Comparator.comparingInt(CourseRequest.ModuleRequest::sequenceNumber))
                .toList();
        if (existingModules.size() != sortedRequests.size()) {
            return false;
        }
        for (int moduleIndex = 0; moduleIndex < existingModules.size(); moduleIndex++) {
            var existing = existingModules.get(moduleIndex);
            var requested = sortedRequests.get(moduleIndex);
            if (!existing.getTitle().equals(requested.title().trim())
                    || !existing.getDescription().equals(requested.description().trim())
                    || existing.getSequenceNumber() != requested.sequenceNumber()) {
                return false;
            }
            List<Lesson> existingLessons = existing.getLessons().stream()
                    .sorted(Comparator.comparingInt(Lesson::getSequenceNumber))
                    .toList();
            List<CourseRequest.LessonRequest> requestedLessons = requested.lessons().stream()
                    .sorted(Comparator.comparingInt(CourseRequest.LessonRequest::sequenceNumber))
                    .toList();
            if (existingLessons.size() != requestedLessons.size()) {
                return false;
            }
            for (int lessonIndex = 0; lessonIndex < existingLessons.size(); lessonIndex++) {
                Lesson existingLesson = existingLessons.get(lessonIndex);
                CourseRequest.LessonRequest requestedLesson = requestedLessons.get(lessonIndex);
                if (!existingLesson.getTitle().equals(requestedLesson.title().trim())
                        || !existingLesson.getDescription().equals(requestedLesson.description().trim())
                        || !existingLesson.getContent().equals(requestedLesson.content().trim())
                        || existingLesson.getDurationMinutes() != requestedLesson.durationMinutes()
                        || existingLesson.getSequenceNumber() != requestedLesson.sequenceNumber()) {
                    return false;
                }
            }
        }
        return true;
    }
}
