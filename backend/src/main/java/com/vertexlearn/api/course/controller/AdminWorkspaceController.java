package com.vertexlearn.api.course.controller;

import com.vertexlearn.api.course.dto.AdminEnrollmentResponse;
import com.vertexlearn.api.course.dto.AdminStatisticsResponse;
import com.vertexlearn.api.course.dto.AdminStudentResponse;
import com.vertexlearn.api.course.service.AdminWorkspaceService;
import com.vertexlearn.api.course.service.EnrollmentService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin")
public class AdminWorkspaceController {

    private final AdminWorkspaceService adminWorkspaceService;
    private final EnrollmentService enrollmentService;

    public AdminWorkspaceController(
            AdminWorkspaceService adminWorkspaceService,
            EnrollmentService enrollmentService
    ) {
        this.adminWorkspaceService = adminWorkspaceService;
        this.enrollmentService = enrollmentService;
    }

    @GetMapping("/students")
    public List<AdminStudentResponse> getStudents() {
        return adminWorkspaceService.getStudents();
    }

    @PatchMapping("/students/{studentId}/enabled")
    public AdminStudentResponse setStudentEnabled(
            @PathVariable Long studentId,
            @Valid @RequestBody StudentEnabledRequest request
    ) {
        return adminWorkspaceService.setStudentEnabled(studentId, request.enabled());
    }

    @GetMapping("/enrollments")
    public List<AdminEnrollmentResponse> getEnrollments() {
        return enrollmentService.getAllForAdmin();
    }

    @GetMapping("/statistics")
    public AdminStatisticsResponse getStatistics() {
        return adminWorkspaceService.getStatistics();
    }

    public record StudentEnabledRequest(@NotNull Boolean enabled) {
    }
}
