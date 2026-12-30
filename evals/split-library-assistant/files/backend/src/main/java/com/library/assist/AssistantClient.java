package com.library.assist;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

@Component
public class AssistantClient {

    private final RestClient restClient;

    public AssistantClient(
            @Value("${assistant.base-url}") String baseUrl,
            @Value("${assistant.caller-key}") String callerKey) {
        this.restClient = RestClient.builder()
                .baseUrl(baseUrl)
                .defaultHeader("X-Caller-Key", callerKey)
                .build();
    }

    public String ask(AssistantPayload payload) {
        return restClient.post()
                .uri("/chat")
                .contentType(MediaType.APPLICATION_JSON)
                .body(payload)
                .retrieve()
                .body(String.class);
    }
}
