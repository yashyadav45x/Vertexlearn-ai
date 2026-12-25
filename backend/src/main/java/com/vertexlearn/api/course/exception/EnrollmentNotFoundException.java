package com.vertexlearn.api.course.exception;

public class EnrollmentNotFoundException extends RuntimeException {

    public EnrollmentNotFoundException() {
        super("Enrollment or lesson not found.");
    }
}
