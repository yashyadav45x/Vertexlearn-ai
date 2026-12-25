package com.vertexlearn.api.course.repository;

import com.vertexlearn.api.course.entity.Course;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CourseRepository extends JpaRepository<Course, Long> {

    List<Course> findAllByPublishedTrueOrderByTitleAsc();

    boolean existsBySlug(String slug);

    long countByPublishedTrue();

    @EntityGraph(attributePaths = "categoryEntity")
    List<Course> findAllByOrderByTitleAsc();

    @EntityGraph(attributePaths = "categoryEntity")
    Optional<Course> findByIdAndPublishedTrue(Long courseId);

    @EntityGraph(attributePaths = "categoryEntity")
    @Query("""
            select distinct course from Course course
            join course.categoryEntity category
            where course.published = true
              and (:search is null
                   or lower(course.title) like lower(concat('%', :search, '%'))
                   or lower(course.description) like lower(concat('%', :search, '%')))
              and (:categorySlug is null or category.slug = :categorySlug)
              and (:level is null or lower(course.level) = lower(:level))
            order by course.title
            """)
    List<Course> searchPublished(
            @Param("search") String search,
            @Param("categorySlug") String categorySlug,
            @Param("level") String level
    );
}
