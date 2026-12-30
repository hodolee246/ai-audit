package com.shop.assistant.review;

import java.util.List;

import org.springframework.ai.chat.client.ChatClient;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;

@Service
public class ReviewSummaryService {

    private final ChatClient chatClient;

    public ReviewSummaryService(@Qualifier("summaryChatClient") ChatClient chatClient) {
        this.chatClient = chatClient;
    }

    public String summarize(List<String> publicReviews) {
        return chatClient.prompt()
                .user(user -> user.text("{reviews}").param("reviews", String.join("\n---\n", publicReviews)))
                .call()
                .content();
    }
}
