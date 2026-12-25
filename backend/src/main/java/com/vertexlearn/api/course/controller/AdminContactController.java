package com.vertexlearn.api.course.controller;

import com.vertexlearn.api.course.dto.ContactSubmissionResponse;
import com.vertexlearn.api.course.service.ContactService;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/contact-submissions")
public class AdminContactController {

    private final ContactService contactService;

    public AdminContactController(ContactService contactService) {
        this.contactService = contactService;
    }

    @GetMapping
    public List<ContactSubmissionResponse> getAll() {
        return contactService.getAll();
    }
}
