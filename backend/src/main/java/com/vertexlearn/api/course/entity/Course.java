package com.vertexlearn.api.course.entity;

import jakarta.persistence.Column;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.Min;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "courses", uniqueConstraints = {
        @UniqueConstraint(name = "uk_courses_slug", columnNames = "slug")
})
public class Course {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank
    @Size(max = 160)
    @Column(nullable = false, length = 160)
    private String title;

    @NotBlank
    @Size(max = 180)
    @Column(nullable = false, length = 180)
    private String slug;

    @NotBlank
    @Column(nullable = false, columnDefinition = "TEXT")
    private String description;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String syllabus;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "category_id", nullable = false)
    private Category categoryEntity;

    @NotBlank
    @Size(max = 120)
    @Column(name = "instructor_name", nullable = false, length = 120)
    private String instructorName;

    @NotBlank
    @Size(max = 40)
    @Column(name = "course_level", nullable = false, length = 40)
    private String level;

    @Column(name = "duration_minutes", nullable = false)
    private int durationMinutes;

    @NotBlank
    @Size(max = 2048)
    @Column(name = "thumbnail_url", nullable = false, length = 2048)
    private String thumbnailUrl;

    @Size(max = 2048)
    @Column(name = "video_url", length = 2048)
    private String videoUrl;

    @Min(5)
    @Column(name = "video_duration_minutes")
    private Integer videoDurationMinutes;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal price;

    @NotBlank
    @Size(min = 3, max = 3)
    @Column(name = "currency_code", nullable = false, length = 3)
    private String currencyCode;

    @Column(nullable = false)
    private boolean published;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @OneToMany(mappedBy = "course", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("sequenceNumber ASC")
    private List<CourseModule> modules = new ArrayList<>();

    protected Course() {
    }

    public Course(
            String title,
            String slug,
            String description,
            String syllabus,
            Category categoryEntity,
            String instructorName,
            String level,
            int durationMinutes,
            String thumbnailUrl,
            String videoUrl,
            Integer videoDurationMinutes,
            BigDecimal price,
            String currencyCode,
            boolean published
    ) {
        this.title = title;
        this.slug = slug;
        this.description = description;
        this.syllabus = syllabus;
        this.categoryEntity = categoryEntity;
        this.instructorName = instructorName;
        this.level = level;
        this.durationMinutes = durationMinutes;
        this.thumbnailUrl = thumbnailUrl;
        this.videoUrl = videoUrl;
        this.videoDurationMinutes = videoDurationMinutes;
        this.price = price;
        this.currencyCode = currencyCode;
        this.published = published;
    }

    public void update(
            String title,
            String slug,
            String description,
            String syllabus,
            Category categoryEntity,
            String instructorName,
            String level,
            int durationMinutes,
            String thumbnailUrl,
            String videoUrl,
            Integer videoDurationMinutes,
            BigDecimal price,
            String currencyCode
    ) {
        this.title = title;
        this.slug = slug;
        this.description = description;
        this.syllabus = syllabus;
        this.categoryEntity = categoryEntity;
        this.instructorName = instructorName;
        this.level = level;
        this.durationMinutes = durationMinutes;
        this.thumbnailUrl = thumbnailUrl;
        this.videoUrl = videoUrl;
        this.videoDurationMinutes = videoDurationMinutes;
        this.price = price;
        this.currencyCode = currencyCode;
    }

    public void replaceModules(List<CourseModule> replacements) {
        modules.clear();
        replacements.forEach(module -> {
            module.setCourse(this);
            modules.add(module);
        });
    }

    public void setPublished(boolean published) {
        this.published = published;
    }

    public Long getId() {
        return id;
    }

    public String getTitle() {
        return title;
    }

    public String getDescription() {
        return description;
    }

    public String getCategory() {
        return categoryEntity.getName();
    }

    public String getLevel() {
        return level;
    }

    public String getSlug() {
        return slug;
    }

    public String getSyllabus() {
        return syllabus;
    }

    public Category getCategoryEntity() {
        return categoryEntity;
    }

    public String getInstructorName() {
        return instructorName;
    }

    public int getDurationMinutes() {
        return durationMinutes;
    }

    public String getThumbnailUrl() {
        return thumbnailUrl;
    }

    public String getVideoUrl() {
        return videoUrl;
    }

    public Integer getVideoDurationMinutes() {
        return videoDurationMinutes;
    }

    public BigDecimal getPrice() {
        return price;
    }

    public String getCurrencyCode() {
        return currencyCode;
    }

    public List<CourseModule> getModules() {
        return List.copyOf(modules);
    }

    public boolean isPublished() {
        return published;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    @PrePersist
    protected void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        this.createdAt = now;
        this.updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }
}
