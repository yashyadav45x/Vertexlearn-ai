package com.vertexlearn.api.tutor;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.vertexlearn.api.security.DatabaseUserDetailsService;
import com.vertexlearn.api.tutor.dto.TutorChatResponse;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(TutorController.class)
@AutoConfigureMockMvc(addFilters = false)
class TutorControllerTest {
    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private TutorService tutorService;

    @MockitoBean
    private DatabaseUserDetailsService userDetailsService;

    @Test
    void chatReturnsTutorAnswer() throws Exception {
        given(tutorService.chat(any())).willReturn(new TutorChatResponse("Start with variables."));

        mockMvc.perform(post("/api/tutor/chat")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "courseId": 7,
                                  "message": "What is a variable?",
                                  "history": []
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.answer").value("Start with variables."));
    }

    @Test
    void chatRejectsBlankMessage() throws Exception {
        mockMvc.perform(post("/api/tutor/chat")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "courseId": null,
                                  "message": " ",
                                  "history": []
                                }
                                """))
                .andExpect(status().isBadRequest());
    }
}
