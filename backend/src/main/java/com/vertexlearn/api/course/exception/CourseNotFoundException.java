package com.vertexlearn.api.course.exception;

public class CourseNotFoundException extends RuntimeException {

    public CourseNotFoundException(Long courseId) {
        super("Course not found with id " + courseId);
    }
}
