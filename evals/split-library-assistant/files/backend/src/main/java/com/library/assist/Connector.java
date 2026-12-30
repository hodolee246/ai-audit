package com.library.assist;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;

@Entity
public class Connector {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long memberId;

    private String url;

    protected Connector() {}

    public Connector(Long memberId, String url) {
        this.memberId = memberId;
        this.url = url;
    }
}
