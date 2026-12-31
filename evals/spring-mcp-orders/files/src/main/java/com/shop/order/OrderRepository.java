package com.shop.order;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OrderRepository extends JpaRepository<Order, Long> {

    Optional<Order> findByIdAndCustomerId(long id, String customerId);

    List<Order> findTop1000ByOrderedAtBetween(LocalDate from, LocalDate to);
}
