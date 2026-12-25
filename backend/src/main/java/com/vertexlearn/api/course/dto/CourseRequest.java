package com.vertexlearn.api.course.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.List;

public record CourseRequest(
        @NotBlank @Size(max = 160) String title,
        @NotBlank @Size(max = 180) @Pattern(regexp = "[a-z0-9]+(?:-[a-z0-9]+)*") String slug,
        @NotBlank String description,
        @NotBlank String syllabus,
        @NotNull Long categoryId,
        @NotBlank @Size(max = 120) String instructorName,
        @NotBlank @Pattern(regexp = "Beginner|Intermediate|Advanced") String level,
        @Positive int durationMinutes,
        @NotBlank @Size(max = 2048)
        @Pattern(
                regexp = "^(https?://\\S+|/[^/\\s]\\S*)$",
                message = "must be an http(s) URL or a relative path starting with /"
        )
        String thumbnailUrl,
        @NotNull @DecimalMin("0.00") @DecimalMax("0.00") BigDecimal price,
        @NotBlank @Pattern(regexp = "[A-Z]{3}") String currencyCode,
        boolean published,
        @NotEmpty List<@Valid ModuleRequest> modules,
        @Size(max = 2048)
        @Pattern(
                regexp = "^(|https?://(?:(?:www\\.)?youtube\\.com/watch\\?v=|youtu\\.be/|(?:www\\.)?youtube\\.com/embed/|(?:www\\.)?youtube-nocookie\\.com/embed/)[A-Za-z0-9_-]{11}(?:[?&][A-Za-z0-9_=&%-]*)?)$",
                message = "must be a YouTube video URL"
        )
        String videoUrl,
        @Min(5) Integer videoDurationMinutes
) {

    @jakarta.validation.constraints.AssertTrue(message = "A video must have a declared duration of at least 5 minutes.")
    public boolean isVideoDurationValid() {
        boolean hasVideo = videoUrl != null && !videoUrl.isBlank();
        return hasVideo == (videoDurationMinutes != null)
                && (!hasVideo || videoDurationMinutes >= 5);
    }

    public record ModuleRequest(
            @NotBlank @Size(max = 160) String title,
            @NotBlank String description,
            @Positive int sequenceNumber,
            @NotEmpty List<@Valid LessonRequest> lessons
    ) {
    }

    public record LessonRequest(
            @NotBlank @Size(max = 180) String title,
            @NotBlank String description,
            @NotBlank String content,
            @Positive int durationMinutes,
            @Positive int sequenceNumber
    ) {
    }
}
