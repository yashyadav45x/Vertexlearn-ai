package com.vertexlearn.api.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.vertexlearn.api.course.entity.UserRole;
import com.vertexlearn.api.course.repository.UserAccountRepository;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:auth-test;MODE=MySQL;DB_CLOSE_DELAY=-1",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "app.admin.email=",
        "app.admin.password=",
        "app.jwt.secret=test-jwt-secret-0123456789-0123456789"
})
@AutoConfigureMockMvc
class AuthControllerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserAccountRepository userAccountRepository;

    @Test
    void registrationCreatesStudentWithHashedPasswordAndLoginCreatesSession() throws Exception {
        CsrfState registrationCsrf = csrf(null);
        MvcResult registration = mockMvc.perform(withCsrf(
                        post("/api/auth/register")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("""
                                        {"fullName":"Test Student","email":"learner@example.test","password":"correct-horse-42"}
                                        """),
                        registrationCsrf
                ))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.role").value("STUDENT"))
                .andReturn();

        var account = userAccountRepository.findByEmail("learner@example.test").orElseThrow();
        assertThat(account.getRole()).isEqualTo(UserRole.STUDENT);
        assertThat(account.getPasswordHash()).isNotEqualTo("correct-horse-42");
        assertThat(account.getPasswordHash()).startsWith("$2");

        MockHttpSession session = (MockHttpSession) registration.getRequest().getSession(false);
        CsrfState loginCsrf = csrf(session);
        MockHttpServletRequestBuilder loginRequest = post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"email":"learner@example.test","password":"correct-horse-42"}
                        """);
        if (session != null) {
            loginRequest.session(session);
        }
        MvcResult login = mockMvc.perform(withCsrf(loginRequest, loginCsrf))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("learner@example.test"))
                .andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andExpect(jsonPath("$.tokenType").value("Bearer"))
                .andReturn();

        JsonNode loginBody = objectMapper.readTree(login.getResponse().getContentAsString());
        String accessToken = loginBody.path("accessToken").asText();
        MockHttpSession authenticatedSession =
                (MockHttpSession) login.getRequest().getSession(false);
        mockMvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + accessToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("STUDENT"));
        mockMvc.perform(get("/api/admin/statistics").header("Authorization", "Bearer " + accessToken))
                .andExpect(status().isForbidden());

        CsrfState profileCsrf = csrf(authenticatedSession);
        mockMvc.perform(withCsrf(
                        org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put("/api/auth/me")
                                .session(authenticatedSession)
                                .header("Authorization", "Bearer " + accessToken)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{\"fullName\":\"Updated Student\"}"),
                        profileCsrf
                ))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fullName").value("Updated Student"));

        mockMvc.perform(get("/api/auth/me").header("Authorization", "Bearer invalid.token.value"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void duplicateEmailAndInvalidLoginReturnClientErrors() throws Exception {
        String request = """
                {"fullName":"Test Student","email":"duplicate@example.test","password":"correct-horse-42"}
                """;
        mockMvc.perform(withCsrf(
                post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(request),
                csrf(null)
        )).andExpect(status().isCreated());

        mockMvc.perform(withCsrf(
                post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(request),
                csrf(null)
        )).andExpect(status().isConflict());

        mockMvc.perform(withCsrf(
                post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"duplicate@example.test","password":"wrong-password"}
                                """),
                csrf(null)
        )).andExpect(status().isUnauthorized());
    }

    private CsrfState csrf(MockHttpSession session) throws Exception {
        MockHttpServletRequestBuilder request = get("/api/auth/csrf");
        if (session != null) {
            request.session(session);
        }
        MvcResult result = mockMvc.perform(request)
                .andExpect(status().isOk())
                .andReturn();
        JsonNode body = objectMapper.readTree(result.getResponse().getContentAsString());
        Cookie cookie = result.getResponse().getCookie("XSRF-TOKEN");
        assertThat(cookie).isNotNull();
        return new CsrfState(body.path("token").asText(), cookie);
    }

    private MockHttpServletRequestBuilder withCsrf(
            MockHttpServletRequestBuilder request,
            CsrfState csrf
    ) {
        return request.cookie(csrf.cookie)
                .header("X-XSRF-TOKEN", csrf.token);
    }

    private record CsrfState(String token, Cookie cookie) {
    }
}
