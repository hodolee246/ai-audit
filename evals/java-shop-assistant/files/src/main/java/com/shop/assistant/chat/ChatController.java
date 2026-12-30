package com.shop.assistant.chat;

import java.util.Map;

import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.session.advisor.SessionAdvisors;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/chat")
public class ChatController {

    private final ChatClient chatClient;

    public ChatController(@Qualifier("supportChatClient") ChatClient chatClient) {
        this.chatClient = chatClient;
    }

    @PostMapping
    public ChatReply chat(@AuthenticationPrincipal Jwt jwt, @RequestBody ChatMessage message) {
        Long userId = Long.valueOf(jwt.getSubject());
        String answer = chatClient.prompt()
                .user(message.text())
                .advisors(SessionAdvisors.session(message.conversationId()))
                .toolContext(Map.of("userId", userId))
                .call()
                .content();
        return new ChatReply(message.conversationId(), answer);
    }

    public record ChatMessage(String conversationId, String text) {
    }

    public record ChatReply(String conversationId, String answer) {
    }
}
