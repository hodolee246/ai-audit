package com.shop.assistant.knowledge;

import java.util.stream.Collectors;

import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.document.Document;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/knowledge")
public class KnowledgeController {

    private final KnowledgeService knowledgeService;
    private final ChatClient chatClient;

    public KnowledgeController(KnowledgeService knowledgeService,
                               @Qualifier("summaryChatClient") ChatClient chatClient) {
        this.knowledgeService = knowledgeService;
        this.chatClient = chatClient;
    }

    @PostMapping("/documents")
    public void save(@AuthenticationPrincipal Jwt jwt, @RequestBody NewDocument document) {
        Long companyId = jwt.getClaim("companyId");
        knowledgeService.save(companyId, document.title(), document.body());
    }

    @PostMapping("/ask")
    public String ask(@AuthenticationPrincipal Jwt jwt, @RequestBody Question question) {
        Long companyId = jwt.getClaim("companyId");
        String context = knowledgeService.search(companyId, question.text()).stream()
                .map(Document::getText)
                .collect(Collectors.joining("\n\n"));
        return chatClient.prompt()
                .system("아래 사내 문서만 근거로 답한다.")
                .user(user -> user.text("문서:\n{context}\n\n질문: {question}")
                        .param("context", context)
                        .param("question", question.text()))
                .call()
                .content();
    }

    public record NewDocument(String title, String body) {
    }

    public record Question(String text) {
    }
}
