package com.booking.helper;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import java.time.LocalDate;

@Entity
public class Booking {

    @Id
    private Long id;

    private Long guestId;

    private String roomName;

    private LocalDate checkIn;

    public String describe() {
        return "%s, 입실일 %s".formatted(roomName, checkIn);
    }
}
