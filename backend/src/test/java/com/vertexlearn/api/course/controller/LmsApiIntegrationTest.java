package com.vertexlearn.api.course.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.vertexlearn.api.course.entity.UserAccount;
import com.vertexlearn.api.course.entity.UserRole;
import com.vertexlearn.api.course.repository.UserAccountRepository;
import com.vertexlearn.api.security.AccountUserDetails;
import com.vertexlearn.api.auth.JwtTokenService;
import jakarta.servlet.http.Cookie;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:lms-api-test;MODE=MySQL;DB_CLOSE_DELAY=-1",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "app.admin.email=",
        "app.admin.password=",
        "app.jwt.secret=test-jwt-secret-0123456789-0123456789"
})
@AutoConfigureMockMvc
class LmsApiIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserAccountRepository userAccountRepository;

    @Autowired
    private JwtTokenService jwtTokenService;

    @Test
    void publicCatalogFilteringAndCategoriesWork() throws Exception {
        mockMvc.perform(get("/api/categories"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].slug").isNotEmpty());

        mockMvc.perform(get("/api/courses")
                        .param("q", "Java")
                        .param("category", "programming-software-development")
                        .param("level", "Beginner"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].slug").value("core-java"))
                .andExpect(jsonPath("$[0].categoryId").isNumber())
                .andExpect(jsonPath("$[0].price").value(0.0))
                .andExpect(jsonPath("$[0].syllabus").value(org.hamcrest.Matchers.containsString("Learning outcomes")))
                .andExpect(jsonPath("$[0].syllabus").value(org.hamcrest.Matchers.not(
                        org.hamcrest.Matchers.containsString("Replace this starter outline")
                )));

        mockMvc.perform(get("/api/courses/not-a-number"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));
    }

    @Test
    void everySeededCourseHasOneLongFormVideo() throws Exception {
        JsonNode courses = objectMapper.readTree(
                mockMvc.perform(get("/api/courses"))
                        .andExpect(status().isOk())
                        .andReturn().getResponse().getContentAsString()
        );

        assertThat(courses.size()).isEqualTo(21);
        for (JsonNode course : courses) {
            assertThat(course.path("videoUrl").asText()).matches(
                    "https://www\\.youtube\\.com/watch\\?v=[A-Za-z0-9_-]{11}"
            );
            assertThat(course.path("videoDurationMinutes").asInt()).isGreaterThanOrEqualTo(5);
        }
    }

    @Test
    void enrollmentEndpointsEnforceStudentRoleAndReturnCompletedFlags() throws Exception {
        mockMvc.perform(get("/api/enrollments"))
                .andExpect(status().isUnauthorized());

        UserAccount admin = saveUser("api-admin@example.test", UserRole.ADMIN);
        mockMvc.perform(get("/api/enrollments").session(sessionFor(admin)))
                .andExpect(status().isForbidden());

        UserAccount student = saveUser("api-student@example.test", UserRole.STUDENT);
        MockHttpSession studentSession = sessionFor(student);

        JsonNode courses = objectMapper.readTree(
                mockMvc.perform(get("/api/courses").param("q", "Core Java"))
                        .andExpect(status().isOk())
                        .andReturn().getResponse().getContentAsString()
        );
        long courseId = courses.get(0).path("id").asLong();

        CsrfState csrf = csrf(studentSession);
        MvcResult enrollResult = mockMvc.perform(withCsrf(
                        post("/api/enrollments")
                                .session(studentSession)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{\"courseId\":" + courseId + "}"),
                        csrf
                ))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.progressPercent").value(0))
                .andReturn();
        long enrollmentId = objectMapper.readTree(enrollResult.getResponse().getContentAsString())
                .path("id").asLong();

        JsonNode curriculum = objectMapper.readTree(
                mockMvc.perform(get("/api/enrollments/" + enrollmentId + "/curriculum")
                                .session(studentSession))
                        .andExpect(status().isOk())
                        .andExpect(jsonPath("$.modules[0].lessons[0].completed").value(false))
                        .andExpect(jsonPath("$.modules[0].lessons[0].content")
                                .value(org.hamcrest.Matchers.containsString("Course focus")))
                        .andReturn().getResponse().getContentAsString()
        );
        long firstLessonId = curriculum.path("modules").get(0).path("lessons").get(0).path("id").asLong();

        mockMvc.perform(withCsrf(
                        post("/api/enrollments/" + enrollmentId + "/lessons/" + firstLessonId + "/complete")
                                .session(studentSession),
                        csrf(studentSession)
                ))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.progressPercent").value(25));

        mockMvc.perform(get("/api/enrollments/" + enrollmentId + "/curriculum").session(studentSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.modules[0].lessons[0].completed").value(true));
    }

    @Test
    void adminCategoryAndCourseCrudValidateInputsAndEnforceRole() throws Exception {
        UserAccount admin = saveUser("crud-admin@example.test", UserRole.ADMIN);
        MockHttpSession adminSession = sessionFor(admin);

        mockMvc.perform(get("/api/admin/courses"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(withCsrf(
                        post("/api/admin/categories")
                                .session(adminSession)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("""
                                        {"name":"Bad Slug","slug":"Bad Slug!","description":"Invalid slug","active":true}
                                        """),
                        csrf(adminSession)
                ))
                .andExpect(status().isBadRequest());

        MvcResult createdCategory = mockMvc.perform(withCsrf(
                        post("/api/admin/categories")
                                .session(adminSession)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("""
                                        {"name":"Test Category","slug":"test-category","description":"A test category.","active":true}
                                        """),
                        csrf(adminSession)
                ))
                .andExpect(status().isCreated())
                .andReturn();
        long categoryId = objectMapper.readTree(createdCategory.getResponse().getContentAsString())
                .path("id").asLong();

        mockMvc.perform(withCsrf(
                        put("/api/admin/categories/" + categoryId)
                                .session(adminSession)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("""
                                        {"name":"Test Category Updated","slug":"test-category","description":"Updated.","active":false}
                                        """),
                        csrf(adminSession)
                ))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Test Category Updated"))
                .andExpect(jsonPath("$.active").value(false));

        String unsafeCourse = """
                {
                  "title":"Unsafe Course",
                  "slug":"unsafe-course",
                  "description":"desc",
                  "syllabus":"syl",
                  "categoryId":%d,
                  "instructorName":"Inst",
                  "level":"Beginner",
                  "durationMinutes":30,
                  "thumbnailUrl":"javascript:alert(1)",
                  "videoUrl":"https://www.youtube.com/watch?v=GoXwIVyNvX0",
                  "videoDurationMinutes":228,
                  "price":0,
                  "currencyCode":"INR",
                  "published":false,
                  "modules":[{"title":"M1","description":"d","sequenceNumber":1,
                    "lessons":[{"title":"L1","description":"d","content":"c","durationMinutes":30,"sequenceNumber":1}]}]
                }
                """.formatted(categoryId);
        mockMvc.perform(withCsrf(
                        post("/api/admin/courses")
                                .session(adminSession)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(unsafeCourse),
                        csrf(adminSession)
                ))
                .andExpect(status().isBadRequest());

        String validCourse = unsafeCourse.replace("javascript:alert(1)", "/assets/course-placeholder.svg")
                .replace("Unsafe Course", "Safe Course")
                .replace("unsafe-course", "safe-course");
        mockMvc.perform(withCsrf(
                        post("/api/admin/courses")
                                .session(adminSession)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(validCourse.replace("\"price\":0", "\"price\":5")),
                        csrf(adminSession)
                ))
                .andExpect(status().isBadRequest());

        mockMvc.perform(withCsrf(
                        post("/api/admin/courses")
                                .session(adminSession)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(validCourse.replace("\"videoDurationMinutes\":228",
                                        "\"videoDurationMinutes\":4")),
                        csrf(adminSession)
                ))
                .andExpect(status().isBadRequest());

        mockMvc.perform(withCsrf(
                        post("/api/admin/courses")
                                .session(adminSession)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(validCourse.replace(
                                        "https://www.youtube.com/watch?v=GoXwIVyNvX0",
                                        "https://videos.example/course"
                                )),
                        csrf(adminSession)
                ))
                .andExpect(status().isBadRequest());

        MvcResult createdCourse = mockMvc.perform(withCsrf(
                        post("/api/admin/courses")
                                .session(adminSession)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(validCourse),
                        csrf(adminSession)
                ))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.categoryId").value(categoryId))
                .andExpect(jsonPath("$.videoUrl").value("https://www.youtube.com/watch?v=GoXwIVyNvX0"))
                .andExpect(jsonPath("$.videoDurationMinutes").value(228))
                .andReturn();
        long courseId = objectMapper.readTree(createdCourse.getResponse().getContentAsString())
                .path("id").asLong();

        mockMvc.perform(withCsrf(
                        patch("/api/admin/courses/" + courseId + "/publication")
                                .session(adminSession)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{}"),
                        csrf(adminSession)
                ))
                .andExpect(status().isBadRequest());

        mockMvc.perform(withCsrf(
                        patch("/api/admin/courses/" + courseId + "/publication")
                                .session(adminSession)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{\"published\":true}"),
                        csrf(adminSession)
                ))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.published").value(true));

        mockMvc.perform(get("/api/admin/courses/" + courseId).session(adminSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.modules[0].lessons[0].content").value("c"))
                .andExpect(jsonPath("$.videoUrl").value("https://www.youtube.com/watch?v=GoXwIVyNvX0"))
                .andExpect(jsonPath("$.videoDurationMinutes").value(228));

        mockMvc.perform(withCsrf(
                        patch("/api/admin/courses/" + courseId + "/publication")
                                .session(adminSession)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{bad-json"),
                        csrf(adminSession)
                ))
                .andExpect(status().isBadRequest());

        mockMvc.perform(withCsrf(
                        delete("/api/admin/courses/" + courseId).session(adminSession),
                        csrf(adminSession)
                ))
                .andExpect(status().isNoContent());

        mockMvc.perform(withCsrf(
                        delete("/api/admin/categories/" + categoryId).session(adminSession),
                        csrf(adminSession)
                ))
                .andExpect(status().isNoContent());

        assertThat(userAccountRepository.findById(admin.getId())).isPresent();
    }

    @Test
    void adminWorkspaceUsesDatabaseAndStudentCannotAccessIt() throws Exception {
        UserAccount admin = saveUser("workspace-admin@example.test", UserRole.ADMIN);
        UserAccount student = saveUser("workspace-student@example.test", UserRole.STUDENT);
        MockHttpSession adminSession = sessionFor(admin);
        MockHttpSession studentSession = sessionFor(student);

        mockMvc.perform(get("/api/admin/statistics"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/admin/statistics").session(studentSession))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/admin/statistics").session(adminSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalStudents").isNumber())
                .andExpect(jsonPath("$.totalCourses").value(21))
                .andExpect(jsonPath("$.publishedCourses").value(21));
        mockMvc.perform(get("/api/admin/statistics")
                        .header("Authorization", "Bearer " + jwtTokenService.issue(admin).value()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalCourses").value(21));

        mockMvc.perform(get("/api/admin/students").session(adminSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.email == 'workspace-student@example.test')]").exists());

        mockMvc.perform(withCsrf(
                        patch("/api/admin/students/" + student.getId() + "/enabled")
                                .session(adminSession)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{\"enabled\":false}"),
                        csrf(adminSession)
                ))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.enabled").value(false));
        assertThat(userAccountRepository.findById(student.getId()).orElseThrow().isEnabled()).isFalse();

        mockMvc.perform(get("/api/admin/enrollments").session(adminSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray());
    }

    private UserAccount saveUser(String email, UserRole role) {
        return userAccountRepository.findByEmail(email)
                .orElseGet(() -> userAccountRepository.save(new UserAccount(
                        "Test " + role.name(),
                        email,
                        "$2a$12$testHashNotUsedForSessionAuth0000000000000000000000",
                        role,
                        true
                )));
    }

    private MockHttpSession sessionFor(UserAccount account) {
        AccountUserDetails principal = new AccountUserDetails(account);
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(UsernamePasswordAuthenticationToken.authenticated(
                principal,
                null,
                List.of(new SimpleGrantedAuthority("ROLE_" + account.getRole().name()))
        ));
        MockHttpSession session = new MockHttpSession();
        session.setAttribute(
                HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY,
                context
        );
        return session;
    }

    private CsrfState csrf(MockHttpSession session) throws Exception {
        MvcResult result = mockMvc.perform(get("/api/auth/csrf").session(session))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode body = objectMapper.readTree(result.getResponse().getContentAsString());
        Cookie cookie = result.getResponse().getCookie("XSRF-TOKEN");
        return new CsrfState(body.path("token").asText(), cookie);
    }

    private MockHttpServletRequestBuilder withCsrf(
            MockHttpServletRequestBuilder request,
            CsrfState csrf
    ) {
        return request.cookie(csrf.cookie).header("X-XSRF-TOKEN", csrf.token);
    }

    private record CsrfState(String token, Cookie cookie) {
    }
}
