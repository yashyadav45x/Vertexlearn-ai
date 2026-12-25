package com.vertexlearn.api.auth;

import com.vertexlearn.api.course.entity.UserAccount;
import com.vertexlearn.api.course.entity.UserRole;
import com.vertexlearn.api.course.repository.UserAccountRepository;
import java.nio.charset.StandardCharsets;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class AdminAccountInitializer implements ApplicationRunner {

    private final UserAccountRepository userAccountRepository;
    private final PasswordEncoder passwordEncoder;
    private final String email;
    private final String password;

    public AdminAccountInitializer(
            UserAccountRepository userAccountRepository,
            PasswordEncoder passwordEncoder,
            @Value("${app.admin.email:}") String email,
            @Value("${app.admin.password:}") String password
    ) {
        this.userAccountRepository = userAccountRepository;
        this.passwordEncoder = passwordEncoder;
        this.email = email;
        this.password = password;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        boolean hasEmail = !email.isBlank();
        boolean hasPassword = !password.isBlank();
        if (!hasEmail && !hasPassword) {
            return;
        }
        if (!hasEmail || !hasPassword) {
            throw new IllegalStateException("Set both APP_ADMIN_EMAIL and APP_ADMIN_PASSWORD to bootstrap an admin.");
        }
        if (password.length() < 12 || password.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new IllegalStateException("APP_ADMIN_PASSWORD must be at least 12 characters and at most 72 UTF-8 bytes.");
        }

        String normalizedEmail = AuthService.normalizeEmail(email);
        userAccountRepository.findByEmail(normalizedEmail).ifPresentOrElse(account -> {
            if (account.getRole() != UserRole.ADMIN) {
                throw new IllegalStateException("The configured initial admin email belongs to a non-admin account.");
            }
        }, () -> userAccountRepository.save(new UserAccount(
                "VertexLearn Administrator",
                normalizedEmail,
                passwordEncoder.encode(password),
                UserRole.ADMIN,
                true
        )));
    }
}
