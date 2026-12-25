package com.vertexlearn.api.course.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

@Entity
@Table(name = "lessons", uniqueConstraints = {
        @UniqueConstraint(
                name = "uk_lessons_module_sequence",
                columnNames = {"module_id", "sequence_number"}
        )
})
public class Lesson {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "module_id", nullable = false)
    private CourseModule module;

    @Column(nullable = false, length = 180)
    private String title;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String description;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String content;

    @Column(name = "duration_minutes", nullable = false)
    private int durationMinutes;

    @Column(name = "sequence_number", nullable = false)
    private int sequenceNumber;

    protected Lesson() {
    }

    public Lesson(
            String title,
            String description,
            String content,
            int durationMinutes,
            int sequenceNumber
    ) {
        this.title = title;
        this.description = description;
        this.content = content;
        this.durationMinutes = durationMinutes;
        this.sequenceNumber = sequenceNumber;
    }

    void setModule(CourseModule module) {
        this.module = module;
    }

    public Long getId() {
        return id;
    }

    public CourseModule getModule() {
        return module;
    }

    public String getTitle() {
        return title;
    }

    public String getDescription() {
        return description;
    }

    public String getContent() {
        return content;
    }

    public int getDurationMinutes() {
        return durationMinutes;
    }

    public int getSequenceNumber() {
        return sequenceNumber;
    }
}
