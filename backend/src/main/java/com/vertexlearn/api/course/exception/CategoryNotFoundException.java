package com.vertexlearn.api.course.exception;

public class CategoryNotFoundException extends RuntimeException {

    public CategoryNotFoundException(Long categoryId) {
        super("Category not found with id " + categoryId);
    }
}
