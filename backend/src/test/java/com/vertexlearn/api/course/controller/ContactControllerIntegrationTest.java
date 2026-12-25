package com.vertexlearn.api.course.controller;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.Cookie;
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
        "spring.datasource.url=jdbc:h2:mem:contact-test;MODE=MySQL;DB_CLOSE_DELAY=-1",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "app.admin.email=",
        "app.admin.password=",
        "app.jwt.secret=test-jwt-secret-0123456789-0123456789"
})
@AutoConfigureMockMvc
class ContactControllerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void contactSubmissionIsPersistedAndListingIsAdminOnly() throws Exception {
        CsrfState csrf = csrf();
        mockMvc.perform(withCsrf(
                        post("/api/contact")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("""
                                        {
                                          "name":"Test Learner",
                                          "email":"learner@example.test",
                                          "subject":"Course question",
                                          "message":"I would like to know more about this course."
                                        }
                                        """),
                        csrf
                ))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("NEW"));

        mockMvc.perform(get("/api/admin/contact-submissions"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/admin/contact-submissions").session(sessionWithRole("STUDENT")))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/admin/contact-submissions").session(sessionWithRole("ADMIN")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].email").value("learner@example.test"))
                .andExpect(jsonPath("$[0].message").value(
                        "I would like to know more about this course."
                ));
    }

    @Test
    void invalidContactSubmissionIsRejected() throws Exception {
        CsrfState csrf = csrf();
        mockMvc.perform(withCsrf(
                        post("/api/contact")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("""
                                        {
                                          "name":"A",
                                          "email":"invalid",
                                          "subject":"",
                                          "message":"short"
                                        }
                                        """),
                        csrf
                ))
                .andExpect(status().isBadRequest());
    }

    private CsrfState csrf() throws Exception {
        MvcResult result = mockMvc.perform(get("/api/auth/csrf"))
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

    private MockHttpSession sessionWithRole(String role) {
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(UsernamePasswordAuthenticationToken.authenticated(
                "test-" + role.toLowerCase(),
                "not-used",
                java.util.List.of(new SimpleGrantedAuthority("ROLE_" + role))
        ));
        MockHttpSession session = new MockHttpSession();
        session.setAttribute(
                HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY,
                context
        );
        return session;
    }

    private record CsrfState(String token, Cookie cookie) {
    }
}
