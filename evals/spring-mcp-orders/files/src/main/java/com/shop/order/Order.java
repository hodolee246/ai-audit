package com.shop.order;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalDate;

@Entity
@Table(name = "orders")
public class Order {

    @Id
    private long id;
    private String customerId;
    private String receiverName;
    private String address;
    private String status;
    private LocalDate orderedAt;

    public void cancel() {
        this.status = "CANCELED";
    }

    public String statusText() {
        return "주문 " + id + ": " + status;
    }

    public String csvLine() {
        return id + "," + customerId + "," + receiverName + "," + address + "," + status + "," + orderedAt;
    }
}
