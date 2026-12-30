package com.shop.assistant.tool;

import com.shop.assistant.order.OrderService;
import com.shop.assistant.order.OrderView;
import org.springframework.ai.tool.annotation.Tool;
import org.springframework.ai.tool.annotation.ToolParam;
import org.springframework.stereotype.Component;

@Component
public class OrderTools {

    private final OrderService orderService;

    public OrderTools(OrderService orderService) {
        this.orderService = orderService;
    }

    @Tool(description = "주문 번호로 주문 상태, 받는 사람, 배송지를 조회한다")
    public OrderView getOrder(@ToolParam(description = "주문 번호") Long orderId) {
        return orderService.getOrder(orderId);
    }
}
