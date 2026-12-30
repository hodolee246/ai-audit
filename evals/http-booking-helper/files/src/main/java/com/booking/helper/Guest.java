package com.booking.helper;

import java.util.List;
import org.springframework.security.core.userdetails.User;

public class Guest extends User {

    private final Long id;

    public Guest(Long id, String username, String password) {
        super(username, password, List.of());
        this.id = id;
    }

    public Long getId() {
        return id;
    }
}
