package com.vertexlearn.api.course.controller;

import com.vertexlearn.api.course.dto.CourseRequest;
import com.vertexlearn.api.course.dto.CourseResponse;
import com.vertexlearn.api.course.service.CourseService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/courses")
public class AdminCourseController {

    private final CourseService courseService;

    public AdminCourseController(CourseService courseService) {
        this.courseService = courseService;
    }

    @GetMapping
    public List<CourseResponse> getAllCourses() {
        return courseService.getAllCourses();
    }

    @GetMapping("/{courseId}")
    public CourseService.AdminCourseDetailResponse getCourse(@PathVariable Long courseId) {
        return courseService.getAdminCourse(courseId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CourseResponse create(@Valid @RequestBody CourseRequest request) {
        return courseService.createCourse(request);
    }

    @PutMapping("/{courseId}")
    public CourseResponse update(
            @PathVariable Long courseId,
            @Valid @RequestBody CourseRequest request
    ) {
        return courseService.updateCourse(courseId, request);
    }

    @PatchMapping("/{courseId}/publication")
    public CourseResponse setPublished(
            @PathVariable Long courseId,
            @Valid @RequestBody PublicationRequest request
    ) {
        return courseService.setPublished(courseId, request.published());
    }

    @DeleteMapping("/{courseId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long courseId) {
        courseService.deleteCourse(courseId);
    }

    public record PublicationRequest(@NotNull Boolean published) {
    }
}
