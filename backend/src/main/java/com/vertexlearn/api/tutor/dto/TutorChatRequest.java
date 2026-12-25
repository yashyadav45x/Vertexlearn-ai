package com.vertexlearn.api.tutor.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;

public record TutorChatRequest(
        Long courseId,
        @NotBlank @Size(max = 4000) String message,
        List<TutorHistoryMessage> history
) {
    public record TutorHistoryMessage(
            @NotBlank @Size(max = 20) String role,
            @NotBlank @Size(max = 4000) String content
    ) {
    }
}
