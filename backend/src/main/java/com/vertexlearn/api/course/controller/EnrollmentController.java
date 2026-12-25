package com.vertexlearn.api.course.controller;

import com.vertexlearn.api.course.dto.CurriculumResponse;
import com.vertexlearn.api.course.dto.EnrollmentRequest;
import com.vertexlearn.api.course.dto.EnrollmentResponse;
import com.vertexlearn.api.course.service.EnrollmentService;
import com.vertexlearn.api.security.AccountUserDetails;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/enrollments")
public class EnrollmentController {

    private final EnrollmentService enrollmentService;

    public EnrollmentController(EnrollmentService enrollmentService) {
        this.enrollmentService = enrollmentService;
    }

    @GetMapping
    public List<EnrollmentResponse> getMyEnrollments(
            @AuthenticationPrincipal AccountUserDetails user
    ) {
        return enrollmentService.getMyEnrollments(user.getAccount().getId());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public EnrollmentResponse enroll(
            @AuthenticationPrincipal AccountUserDetails user,
            @Valid @RequestBody EnrollmentRequest request
    ) {
        return enrollmentService.enroll(user.getAccount().getId(), request.courseId());
    }

    @GetMapping("/{enrollmentId}/curriculum")
    public CurriculumResponse getCurriculum(
            @AuthenticationPrincipal AccountUserDetails user,
            @PathVariable Long enrollmentId
    ) {
        return enrollmentService.getCurriculum(user.getAccount().getId(), enrollmentId);
    }

    @GetMapping("/{enrollmentId}/progress")
    public EnrollmentResponse getProgress(
            @AuthenticationPrincipal AccountUserDetails user,
            @PathVariable Long enrollmentId
    ) {
        return enrollmentService.getProgress(user.getAccount().getId(), enrollmentId);
    }

    @PostMapping("/{enrollmentId}/lessons/{lessonId}/complete")
    public EnrollmentResponse completeLesson(
            @AuthenticationPrincipal AccountUserDetails user,
            @PathVariable Long enrollmentId,
            @PathVariable Long lessonId
    ) {
        return enrollmentService.completeLesson(user.getAccount().getId(), enrollmentId, lessonId);
    }
}
