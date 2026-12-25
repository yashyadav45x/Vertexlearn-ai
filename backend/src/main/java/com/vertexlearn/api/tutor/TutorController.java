package com.vertexlearn.api.tutor;

import com.vertexlearn.api.tutor.dto.TutorChatRequest;
import com.vertexlearn.api.tutor.dto.TutorChatResponse;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/tutor")
public class TutorController {
    private final TutorService tutorService;

    public TutorController(TutorService tutorService) {
        this.tutorService = tutorService;
    }

    @PostMapping("/chat")
    public TutorChatResponse chat(@Valid @RequestBody TutorChatRequest request) {
        return tutorService.chat(request);
    }
}
