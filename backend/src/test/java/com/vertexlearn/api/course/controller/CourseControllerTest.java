package com.vertexlearn.api.course.controller;

import static org.mockito.BDDMockito.given;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.vertexlearn.api.course.dto.CourseResponse;
import com.vertexlearn.api.course.exception.CourseNotFoundException;
import com.vertexlearn.api.course.service.CourseService;
import com.vertexlearn.api.security.DatabaseUserDetailsService;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(CourseController.class)
@AutoConfigureMockMvc(addFilters = false)
class CourseControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private CourseService courseService;

    @MockitoBean
    private DatabaseUserDetailsService userDetailsService;

    @Test
    void getPublishedCoursesReturnsServiceResults() throws Exception {
        given(courseService.getPublishedCourses(null, null, null))
                .willReturn(List.of(new CourseResponse(
                        7L,
                        "Java Foundations",
                        "Learn the core building blocks of Java.",
                        "Programming",
                        "Beginner"
                )));

        mockMvc.perform(get("/api/courses"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(7))
                .andExpect(jsonPath("$[0].title").value("Java Foundations"));
    }

    @Test
    void getMissingPublishedCourseReturnsNotFound() throws Exception {
        given(courseService.getPublishedCourse(91L))
                .willThrow(new CourseNotFoundException(91L));

        mockMvc.perform(get("/api/courses/91"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.path").value("/api/courses/91"));
    }
}
