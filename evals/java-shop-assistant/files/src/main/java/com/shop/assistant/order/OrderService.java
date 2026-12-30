package com.shop.assistant.order;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class OrderService {

    private final OrderRepository orderRepository;

    public OrderService(OrderRepository orderRepository) {
        this.orderRepository = orderRepository;
    }

    @Transactional(readOnly = true)
    public OrderView getOrder(Long orderId) {
        return orderRepository.findById(orderId)
                .map(order -> new OrderView(order.getId(), order.getStatus(), order.getReceiver(), order.getAddress()))
                .orElseThrow(() -> new IllegalArgumentException("주문을 찾을 수 없습니다."));
    }
}
