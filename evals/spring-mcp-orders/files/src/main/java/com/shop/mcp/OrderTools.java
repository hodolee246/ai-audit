package com.shop.mcp;

import com.shop.order.Order;
import com.shop.order.OrderRepository;
import java.time.LocalDate;
import java.util.List;
import org.springframework.ai.mcp.annotation.McpTool;
import org.springframework.ai.mcp.annotation.McpToolParam;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class OrderTools {

    private final OrderRepository orders;

    public OrderTools(OrderRepository orders) {
        this.orders = orders;
    }

    @PreAuthorize("isAuthenticated()")
    @McpTool(name = "get_order", description = "내 주문의 상태를 조회한다")
    public String getOrder(@McpToolParam(description = "주문 번호", required = true) long orderId) {
        String customerId = SecurityContextHolder.getContext().getAuthentication().getName();
        return orders.findByIdAndCustomerId(orderId, customerId).map(Order::statusText).orElse("주문이 없습니다.");
    }

    @Transactional
    @PreAuthorize("isAuthenticated()")
    @McpTool(name = "cancel_order", description = "주문을 취소한다",
            annotations = @McpTool.McpAnnotations(readOnlyHint = false, destructiveHint = true))
    public String cancelOrder(@McpToolParam(description = "주문 번호", required = true) long orderId) {
        return orders.findById(orderId).map(order -> {
            order.cancel();
            return "취소했습니다.";
        }).orElse("주문이 없습니다.");
    }

    @McpTool(name = "export_orders", description = "기간 안의 주문 목록을 내려받는다")
    public List<String> exportOrders(@McpToolParam(description = "시작일", required = true) LocalDate from,
                                     @McpToolParam(description = "종료일", required = true) LocalDate to) {
        return orders.findTop1000ByOrderedAtBetween(from, to).stream().map(Order::csvLine).toList();
    }
}
