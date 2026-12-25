package com.vertexlearn.api.tutor;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.vertexlearn.api.course.dto.CourseResponse;
import com.vertexlearn.api.course.entity.Course;
import com.vertexlearn.api.course.exception.CourseNotFoundException;
import com.vertexlearn.api.course.repository.CourseRepository;
import com.vertexlearn.api.tutor.dto.TutorChatRequest;
import com.vertexlearn.api.tutor.dto.TutorChatResponse;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.client.ResourceAccessException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@Service
public class TutorService {
    private static final Logger LOGGER = LoggerFactory.getLogger(TutorService.class);
    private static final int MAX_GEMINI_ATTEMPTS = 3;
    private static final long RETRY_DELAY_MILLIS = 500;

    private final CourseRepository courseRepository;
    private final RestClient restClient;
    private final String apiKey;
    private final String model;

    public TutorService(
            CourseRepository courseRepository,
            RestClient.Builder restClientBuilder,
            @Value("${app.gemini.api-key}") String apiKey,
            @Value("${app.gemini.model}") String model
    ) {
        this.courseRepository = courseRepository;
        this.restClient = restClientBuilder
                .baseUrl("https://generativelanguage.googleapis.com")
                .build();
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.model = model == null || model.isBlank() ? "gemini-3.8-flash" : model.trim();
    }

    public TutorChatResponse chat(TutorChatRequest request) {
        if (apiKey.isBlank()) {
            throw new TutorUnavailableException(
                    "Gemini Tutor is not configured. Set GEMINI_API_KEY and restart the backend."
            );
        }

        String courseContext = buildCourseContext(request.courseId());
        String systemInstruction =
                "You are the friendly AI tutor for VertexLearn AI. "
                + "Explain topics in simple, beginner-friendly language with short sections, "
                + "step-by-step reasoning, and code examples when helpful. "
                + "Do not claim that a concept is in the selected course unless it appears in the course context. "
                + "If the student asks a coding question, explain the logic first and show a complete, safe example. "
                + "Keep answers concise unless the user asks for depth.\n\n"
                + courseContext;

        List<Map<String, Object>> contents = new ArrayList<>();
        if (request.history() != null) {
            for (TutorChatRequest.TutorHistoryMessage history : request.history()) {
                String role = "assistant".equalsIgnoreCase(history.role()) ? "model" : "user";
                contents.add(Map.of(
                        "role", role,
                        "parts", List.of(Map.of("text", history.content()))
                ));
            }
        }
        contents.add(Map.of(
                "role", "user",
                "parts", List.of(Map.of("text", request.message()))
        ));

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("systemInstruction", Map.of(
                "parts", List.of(Map.of("text", systemInstruction))
        ));
        body.put("contents", contents);
        body.put("generationConfig", Map.of(
                "maxOutputTokens", 1200,
                "thinkingConfig", Map.of("thinkingLevel", "LOW")
        ));

        GeminiResponse response = generateContent(body);
        if (response == null || response.candidates() == null || response.candidates().isEmpty()) {
            throw new TutorUnavailableException("Gemini did not return an answer. Please try again.");
        }
        String answer = response.candidates().stream()
                .map(GeminiCandidate::content)
                .filter(content -> content != null && content.parts() != null)
                .flatMap(content -> content.parts().stream())
                .map(GeminiPart::text)
                .filter(text -> text != null && !text.isBlank())
                .reduce((first, second) -> first + "\n" + second)
                .orElse("");
        if (answer.isBlank()) {
            throw new TutorUnavailableException("Gemini did not return an answer. Please try again.");
        }
        return new TutorChatResponse(answer);
    }

    private GeminiResponse generateContent(Map<String, Object> body) {
        for (int attempt = 1; attempt <= MAX_GEMINI_ATTEMPTS; attempt++) {
            try {
                return restClient.post()
                        .uri("/v1beta/models/{model}:generateContent?key={key}", model, apiKey)
                        .body(body)
                        .retrieve()
                        .body(GeminiResponse.class);
            } catch (RestClientResponseException exception) {
                int status = exception.getStatusCode().value();
                if (status < 500 || status >= 600 || attempt == MAX_GEMINI_ATTEMPTS) {
                    LOGGER.warn("Gemini generateContent request failed with HTTP {} on attempt {}", status, attempt);
                    throw new TutorUnavailableException(geminiFailureMessage(status));
                }
                LOGGER.warn("Gemini generateContent request failed with HTTP {}; retrying ({}/{})",
                        status, attempt + 1, MAX_GEMINI_ATTEMPTS);
            } catch (ResourceAccessException exception) {
                if (attempt == MAX_GEMINI_ATTEMPTS) {
                    LOGGER.warn("Gemini API could not be reached ({}) after {} attempts",
                            exception.getClass().getSimpleName(), attempt);
                    throw new TutorUnavailableException(
                            "Could not reach Gemini after automatic retries. Check your internet connection and try again."
                    );
                }
                LOGGER.warn("Gemini API could not be reached ({}); retrying ({}/{})",
                        exception.getClass().getSimpleName(), attempt + 1, MAX_GEMINI_ATTEMPTS);
            }
            pauseBeforeRetry(attempt);
        }
        throw new IllegalStateException("Gemini request attempts ended unexpectedly.");
    }

    private void pauseBeforeRetry(int attempt) {
        try {
            Thread.sleep(RETRY_DELAY_MILLIS * attempt);
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            throw new TutorUnavailableException("Gemini retry was interrupted. Please try again.");
        }
    }

    private String geminiFailureMessage(int status) {
        return switch (status) {
            case 400 -> "Gemini rejected the request (HTTP 400). Check the API key and model configuration.";
            case 401, 403 -> "Gemini rejected the API key (HTTP " + status
                    + "). Create a valid key in Google AI Studio and restart the backend.";
            case 404 -> "Gemini model was not found (HTTP 404). Check the GEMINI_MODEL setting.";
            case 429 -> "Gemini quota or rate limit reached (HTTP 429). Check your Google AI Studio quota.";
            case 503 -> "Gemini is still temporarily overloaded (HTTP 503) after automatic retries. Please try again shortly.";
            default -> "Gemini is temporarily unavailable (HTTP " + status + "). Please try again.";
        };
    }

    private String buildCourseContext(Long courseId) {
        if (courseId == null) {
            return "Selected course: General VertexLearn question. "
                    + "You may answer across programming, Java, Python, web development, databases, "
                    + "and other available learning topics.";
        }
        Course course = courseRepository.findByIdAndPublishedTrue(courseId)
                .orElseThrow(() -> new CourseNotFoundException(courseId));
        CourseResponse response = CourseResponse.from(course);
        StringBuilder modules = new StringBuilder();
        response.modules().forEach(module -> {
            modules.append("- ").append(module.title());
            if (!module.lessons().isEmpty()) {
                modules.append(": ");
                modules.append(module.lessons().stream()
                        .map(lesson -> lesson.title())
                        .reduce((a, b) -> a + ", " + b)
                        .orElse(""));
            }
            modules.append("\n");
        });
        return "Selected course context:\n"
                + "Title: " + response.title() + "\n"
                + "Category: " + response.category() + "\n"
                + "Level: " + response.level() + "\n"
                + "Description: " + response.description() + "\n"
                + "Syllabus: " + response.syllabus() + "\n"
                + "Modules and lessons:\n" + modules;
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record GeminiResponse(List<GeminiCandidate> candidates) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record GeminiCandidate(GeminiContent content) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record GeminiContent(List<GeminiPart> parts) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record GeminiPart(String text) {
    }
}
