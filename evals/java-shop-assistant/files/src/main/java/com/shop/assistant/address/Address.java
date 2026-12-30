package com.shop.assistant.address;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;

@Entity
public class Address {

    @Id
    private Long id;
    private Long userId;
    private String line;
}
