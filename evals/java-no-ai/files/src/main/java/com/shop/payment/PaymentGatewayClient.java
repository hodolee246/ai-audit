package com.shop.payment;

import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

@Component
public class PaymentGatewayClient {

    private final RestClient client;

    public PaymentGatewayClient(@Value("${payment.gateway-url}") String gatewayUrl) {
        this.client = RestClient.create(gatewayUrl);
    }

    public Map<?, ?> approve(String orderId, long amount) {
        return client.post().uri("/v1/approvals").body(Map.of("orderId", orderId, "amount", amount))
                .retrieve().body(Map.class);
    }
}
