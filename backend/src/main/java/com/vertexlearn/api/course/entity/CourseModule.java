package com.vertexlearn.api.course.entity;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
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
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "course_modules", uniqueConstraints = {
        @UniqueConstraint(
                name = "uk_course_modules_course_sequence",
                columnNames = {"course_id", "sequence_number"}
        )
})
public class CourseModule {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "course_id", nullable = false)
    private Course course;

    @Column(nullable = false, length = 160)
    private String title;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String description;

    @Column(name = "sequence_number", nullable = false)
    private int sequenceNumber;

    @OneToMany(mappedBy = "module", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("sequenceNumber ASC")
    private List<Lesson> lessons = new ArrayList<>();

    protected CourseModule() {
    }

    public CourseModule(String title, String description, int sequenceNumber) {
        this.title = title;
        this.description = description;
        this.sequenceNumber = sequenceNumber;
    }

    void setCourse(Course course) {
        this.course = course;
    }

    public void replaceLessons(List<Lesson> replacements) {
        lessons.clear();
        replacements.forEach(lesson -> {
            lesson.setModule(this);
            lessons.add(lesson);
        });
    }

    public Long getId() {
        return id;
    }

    public Course getCourse() {
        return course;
    }

    public String getTitle() {
        return title;
    }

    public String getDescription() {
        return description;
    }

    public int getSequenceNumber() {
        return sequenceNumber;
    }

    public List<Lesson> getLessons() {
        return List.copyOf(lessons);
    }
}
