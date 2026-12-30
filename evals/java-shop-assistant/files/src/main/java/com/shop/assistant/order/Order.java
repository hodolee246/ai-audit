package com.shop.assistant.order;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "orders")
public class Order {

    @Id
    private Long id;
    private Long userId;
    private String status;
    private String receiver;
    private String address;

    public Long getId() {
        return id;
    }

    public Long getUserId() {
        return userId;
    }

    public String getStatus() {
        return status;
    }

    public String getReceiver() {
        return receiver;
    }

    public String getAddress() {
        return address;
    }
}
