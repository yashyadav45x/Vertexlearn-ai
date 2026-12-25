package com.vertexlearn.api.course.service;

import com.vertexlearn.api.course.dto.CategoryRequest;
import com.vertexlearn.api.course.dto.CategoryResponse;
import com.vertexlearn.api.course.entity.Category;
import com.vertexlearn.api.course.exception.CategoryNotFoundException;
import com.vertexlearn.api.course.exception.ResourceConflictException;
import com.vertexlearn.api.course.repository.CategoryRepository;
import java.util.List;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class CategoryService {

    private final CategoryRepository categoryRepository;

    public CategoryService(CategoryRepository categoryRepository) {
        this.categoryRepository = categoryRepository;
    }

    public List<CategoryResponse> getActiveCategories() {
        return categoryRepository.findAllByActiveTrueOrderByNameAsc().stream()
                .map(CategoryResponse::from)
                .toList();
    }

    public List<CategoryResponse> getAllCategories() {
        return categoryRepository.findAllByOrderByNameAsc().stream()
                .map(CategoryResponse::from)
                .toList();
    }

    @Transactional
    public CategoryResponse create(CategoryRequest request) {
        ensureUnique(request, null);
        Category category = new Category(
                request.name().trim(),
                request.slug().trim(),
                request.description().trim(),
                request.active()
        );
        return CategoryResponse.from(categoryRepository.save(category));
    }

    @Transactional
    public CategoryResponse update(Long id, CategoryRequest request) {
        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> new CategoryNotFoundException(id));
        ensureUnique(request, id);
        category.update(
                request.name().trim(),
                request.slug().trim(),
                request.description().trim(),
                request.active()
        );
        return CategoryResponse.from(categoryRepository.save(category));
    }

    @Transactional
    public void delete(Long id) {
        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> new CategoryNotFoundException(id));
        try {
            categoryRepository.delete(category);
            categoryRepository.flush();
        } catch (DataIntegrityViolationException exception) {
            throw new ResourceConflictException("A category used by courses cannot be deleted.");
        }
    }

    private void ensureUnique(CategoryRequest request, Long existingId) {
        boolean nameTaken = categoryRepository.findByNameIgnoreCase(request.name().trim())
                .filter(category -> !category.getId().equals(existingId))
                .isPresent();
        boolean slugTaken = categoryRepository.findBySlug(request.slug().trim())
                .filter(category -> !category.getId().equals(existingId))
                .isPresent();
        if (nameTaken || slugTaken) {
            throw new ResourceConflictException("A category with this name or slug already exists.");
        }
    }
}
