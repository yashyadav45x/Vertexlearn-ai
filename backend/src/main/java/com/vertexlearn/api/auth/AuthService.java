package com.vertexlearn.api.auth;

import com.vertexlearn.api.auth.dto.RegisterRequest;
import com.vertexlearn.api.course.entity.UserAccount;
import com.vertexlearn.api.course.entity.UserRole;
import com.vertexlearn.api.course.repository.UserAccountRepository;
import com.vertexlearn.api.course.exception.EnrollmentNotFoundException;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final UserAccountRepository userAccountRepository;
    private final PasswordEncoder passwordEncoder;

    public AuthService(
            UserAccountRepository userAccountRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.userAccountRepository = userAccountRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public UserAccount register(RegisterRequest request) {
        String email = normalizeEmail(request.email());
        if (userAccountRepository.existsByEmail(email)) {
            throw new DuplicateEmailException();
        }

        if (request.password().getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new IllegalArgumentException("Password must not exceed 72 UTF-8 bytes.");
        }

        UserAccount account = new UserAccount(
                request.fullName().trim(),
                email,
                passwordEncoder.encode(request.password()),
                UserRole.STUDENT,
                true
        );
        return userAccountRepository.save(account);
    }

    @Transactional
    public UserAccount updateProfile(Long userId, String fullName) {
        UserAccount account = userAccountRepository.findById(userId)
                .orElseThrow(EnrollmentNotFoundException::new);
        account.updateProfile(fullName.trim());
        return account;
    }

    public static String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
