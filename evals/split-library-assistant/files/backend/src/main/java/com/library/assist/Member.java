package com.library.assist;

import java.util.List;
import org.springframework.security.core.userdetails.User;

public class Member extends User {

    private final Long id;

    public Member(Long id, String username, String password) {
        super(username, password, List.of());
        this.id = id;
    }

    public Long getId() {
        return id;
    }
}
