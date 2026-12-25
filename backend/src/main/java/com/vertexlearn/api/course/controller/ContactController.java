package com.vertexlearn.api.course.controller;

import com.vertexlearn.api.course.dto.ContactRequest;
import com.vertexlearn.api.course.dto.ContactSubmissionResponse;
import com.vertexlearn.api.course.service.ContactService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/contact")
public class ContactController {

    private final ContactService contactService;

    public ContactController(ContactService contactService) {
        this.contactService = contactService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ContactSubmissionResponse submit(@Valid @RequestBody ContactRequest request) {
        return contactService.submit(request);
    }
}
