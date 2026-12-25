package com.vertexlearn.api.course.service;

import com.vertexlearn.api.course.dto.ContactRequest;
import com.vertexlearn.api.course.dto.ContactSubmissionResponse;
import com.vertexlearn.api.course.entity.ContactSubmission;
import com.vertexlearn.api.course.repository.ContactSubmissionRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class ContactService {

    private final ContactSubmissionRepository contactSubmissionRepository;

    public ContactService(ContactSubmissionRepository contactSubmissionRepository) {
        this.contactSubmissionRepository = contactSubmissionRepository;
    }

    @Transactional
    public ContactSubmissionResponse submit(ContactRequest request) {
        ContactSubmission submission = new ContactSubmission(
                request.name().trim(),
                request.email().trim().toLowerCase(java.util.Locale.ROOT),
                request.subject().trim(),
                request.message().trim()
        );
        return ContactSubmissionResponse.from(contactSubmissionRepository.save(submission));
    }

    public List<ContactSubmissionResponse> getAll() {
        return contactSubmissionRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(ContactSubmissionResponse::from)
                .toList();
    }
}
