package com.vertexlearn.api.course.repository;

import com.vertexlearn.api.course.entity.UserAccount;
import com.vertexlearn.api.course.entity.UserRole;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserAccountRepository extends JpaRepository<UserAccount, Long> {

    Optional<UserAccount> findByEmail(String email);

    boolean existsByEmail(String email);

    List<UserAccount> findAllByRoleOrderByCreatedAtDesc(UserRole role);

    long countByRole(UserRole role);

    long countByRoleAndEnabledTrue(UserRole role);

    long countByRoleAndEnabledFalse(UserRole role);
}
