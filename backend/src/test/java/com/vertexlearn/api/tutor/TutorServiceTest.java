package com.vertexlearn.api.tutor;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.jsonPath;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;

import com.vertexlearn.api.course.repository.CourseRepository;
import com.vertexlearn.api.tutor.dto.TutorChatRequest;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

class TutorServiceTest {
    private static final String GEMINI_ENDPOINT =
            "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=test-key";

    @Test
    void reportsRejectedGeminiApiKeyWithoutExposingIt() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        server.expect(requestTo(GEMINI_ENDPOINT))
                .andRespond(withStatus(HttpStatus.FORBIDDEN)
                        .contentType(MediaType.APPLICATION_JSON)
                        .body("{\"error\":{\"message\":\"API key rejected\"}}"));
        TutorService service = new TutorService(
                org.mockito.Mockito.mock(CourseRepository.class),
                builder,
                "test-key",
                "gemini-3.8-flash"
        );

        assertThatThrownBy(() -> service.chat(new TutorChatRequest(
                null, "Explain variables", List.of()
        )))
                .isInstanceOf(TutorUnavailableException.class)
                .hasMessageContaining("API key")
                .hasMessageNotContaining("test-key");

        server.verify();
    }

    @Test
    void reportsGeminiQuotaLimit() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        server.expect(requestTo(GEMINI_ENDPOINT))
                .andRespond(withStatus(HttpStatus.TOO_MANY_REQUESTS)
                        .contentType(MediaType.APPLICATION_JSON)
                        .body("{\"error\":{\"message\":\"Quota exceeded\"}}"));
        TutorService service = new TutorService(
                org.mockito.Mockito.mock(CourseRepository.class),
                builder,
                "test-key",
                "gemini-3.8-flash"
        );

        assertThatThrownBy(() -> service.chat(new TutorChatRequest(
                null, "Explain variables", List.of()
        )))
                .isInstanceOf(TutorUnavailableException.class)
                .hasMessageContaining("quota")
                .hasMessageContaining("429");

        server.verify();
    }

    @Test
    void retriesTemporaryGeminiServerErrorAndReturnsAnswer() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        server.expect(requestTo(GEMINI_ENDPOINT))
                .andExpect(jsonPath("$.generationConfig.thinkingConfig.thinkingLevel").value("LOW"))
                .andExpect(jsonPath("$.generationConfig.maxOutputTokens").value(1200))
                .andRespond(withStatus(HttpStatus.SERVICE_UNAVAILABLE));
        server.expect(requestTo(GEMINI_ENDPOINT))
                .andRespond(withSuccess(
                        "{\"candidates\":[{\"content\":{\"parts\":[{\"text\":\"Answer\"}]}}]}",
                        MediaType.APPLICATION_JSON
                ));
        TutorService service = new TutorService(
                org.mockito.Mockito.mock(CourseRepository.class),
                builder,
                "test-key",
                "gemini-3.8-flash"
        );

        assertThat(service.chat(new TutorChatRequest(null, "Explain variables", List.of())).answer())
                .isEqualTo("Answer");

        server.verify();
    }
}
