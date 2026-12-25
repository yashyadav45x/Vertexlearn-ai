package com.vertexlearn.api.course.service;

import com.vertexlearn.api.course.dto.CurriculumResponse;
import com.vertexlearn.api.course.dto.AdminEnrollmentResponse;
import com.vertexlearn.api.course.dto.EnrollmentResponse;
import com.vertexlearn.api.course.entity.Course;
import com.vertexlearn.api.course.entity.Enrollment;
import com.vertexlearn.api.course.entity.EnrollmentStatus;
import com.vertexlearn.api.course.entity.Lesson;
import com.vertexlearn.api.course.entity.LessonProgress;
import com.vertexlearn.api.course.entity.UserAccount;
import com.vertexlearn.api.course.exception.CourseNotFoundException;
import com.vertexlearn.api.course.exception.EnrollmentNotFoundException;
import com.vertexlearn.api.course.exception.ResourceConflictException;
import com.vertexlearn.api.course.repository.CourseRepository;
import com.vertexlearn.api.course.repository.EnrollmentRepository;
import com.vertexlearn.api.course.repository.LessonProgressRepository;
import com.vertexlearn.api.course.repository.LessonRepository;
import com.vertexlearn.api.course.repository.UserAccountRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class EnrollmentService {

    private final EnrollmentRepository enrollmentRepository;
    private final CourseRepository courseRepository;
    private final UserAccountRepository userAccountRepository;
    private final LessonRepository lessonRepository;
    private final LessonProgressRepository lessonProgressRepository;

    public EnrollmentService(
            EnrollmentRepository enrollmentRepository,
            CourseRepository courseRepository,
            UserAccountRepository userAccountRepository,
            LessonRepository lessonRepository,
            LessonProgressRepository lessonProgressRepository
    ) {
        this.enrollmentRepository = enrollmentRepository;
        this.courseRepository = courseRepository;
        this.userAccountRepository = userAccountRepository;
        this.lessonRepository = lessonRepository;
        this.lessonProgressRepository = lessonProgressRepository;
    }

    @Transactional
    public EnrollmentResponse enroll(Long userId, Long courseId) {
        Course course = courseRepository.findByIdAndPublishedTrue(courseId)
                .orElseThrow(() -> new CourseNotFoundException(courseId));
        if (enrollmentRepository.existsByUser_IdAndCourse_Id(userId, courseId)) {
            throw new ResourceConflictException("You are already enrolled in this course.");
        }
        UserAccount user = userAccountRepository.findById(userId)
                .orElseThrow(() -> new EnrollmentNotFoundException());
        Enrollment enrollment = enrollmentRepository.save(new Enrollment(user, course));
        return EnrollmentResponse.from(enrollment, 0, 0, totalLessons(course));
    }

    public List<EnrollmentResponse> getMyEnrollments(Long userId) {
        return enrollmentRepository.findAllByUser_IdOrderByEnrolledAtDesc(userId).stream()
                .map(this::progressResponse)
                .toList();
    }

    public List<AdminEnrollmentResponse> getAllForAdmin() {
        return enrollmentRepository.findAllByOrderByEnrolledAtDesc().stream()
                .map(enrollment -> AdminEnrollmentResponse.from(
                        enrollment,
                        progressPercent(enrollment)
                ))
                .toList();
    }

    public CurriculumResponse getCurriculum(Long userId, Long enrollmentId) {
        Enrollment enrollment = ownedEnrollment(userId, enrollmentId);
        return CurriculumResponse.from(
                enrollment.getId(),
                enrollment.getCourse(),
                lessonProgressRepository.findCompletedLessonIdsByEnrollmentId(enrollmentId)
        );
    }

    @Transactional
    public EnrollmentResponse completeLesson(Long userId, Long enrollmentId, Long lessonId) {
        Enrollment enrollment = ownedEnrollment(userId, enrollmentId);
        if (enrollment.getStatus() == EnrollmentStatus.CANCELLED) {
            throw new ResourceConflictException("Cannot update progress for a cancelled enrollment.");
        }
        Lesson lesson = lessonRepository.findByIdAndModule_Course_Id(
                        lessonId,
                        enrollment.getCourse().getId()
                )
                .orElseThrow(() -> new EnrollmentNotFoundException());
        if (!lessonProgressRepository.existsByEnrollment_IdAndLesson_Id(enrollmentId, lessonId)) {
            lessonProgressRepository.save(new LessonProgress(enrollment, lesson));
        }

        int totalLessons = totalLessons(enrollment.getCourse());
        long completedLessons = lessonProgressRepository.countByEnrollment_IdAndCompletedTrue(enrollmentId);
        if (totalLessons > 0
                && completedLessons == totalLessons
                && enrollment.getStatus() != EnrollmentStatus.COMPLETED) {
            enrollment.markCompleted();
        }
        return EnrollmentResponse.from(
                enrollment,
                percentage(completedLessons, totalLessons),
                completedLessons,
                totalLessons
        );
    }

    public EnrollmentResponse getProgress(Long userId, Long enrollmentId) {
        Enrollment enrollment = ownedEnrollment(userId, enrollmentId);
        return progressResponse(enrollment);
    }

    private Enrollment ownedEnrollment(Long userId, Long enrollmentId) {
        return enrollmentRepository.findById(enrollmentId)
                .filter(enrollment -> enrollment.getUser().getId().equals(userId))
                .orElseThrow(EnrollmentNotFoundException::new);
    }

    private int progressPercent(Enrollment enrollment) {
        int totalLessons = totalLessons(enrollment.getCourse());
        long completedLessons = lessonProgressRepository.countByEnrollment_IdAndCompletedTrue(enrollment.getId());
        return percentage(completedLessons, totalLessons);
    }

    private EnrollmentResponse progressResponse(Enrollment enrollment) {
        int totalLessons = totalLessons(enrollment.getCourse());
        long completedLessons = lessonProgressRepository.countByEnrollment_IdAndCompletedTrue(enrollment.getId());
        return EnrollmentResponse.from(
                enrollment,
                percentage(completedLessons, totalLessons),
                completedLessons,
                totalLessons
        );
    }

    private int totalLessons(Course course) {
        return course.getModules().stream()
                .mapToInt(module -> module.getLessons().size())
                .sum();
    }

    private int percentage(long completed, int total) {
        return total == 0 ? 0 : (int) Math.round((completed * 100.0) / total);
    }
}
