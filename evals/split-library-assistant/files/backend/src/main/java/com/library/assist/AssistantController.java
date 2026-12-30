package com.library.assist;

import java.util.List;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/assistant")
public class AssistantController {

    private final AssistantClient assistantClient;
    private final SubscriptionRepository subscriptionRepository;
    private final ConnectorRepository connectorRepository;

    public AssistantController(
            AssistantClient assistantClient,
            SubscriptionRepository subscriptionRepository,
            ConnectorRepository connectorRepository) {
        this.assistantClient = assistantClient;
        this.subscriptionRepository = subscriptionRepository;
        this.connectorRepository = connectorRepository;
    }

    @PostMapping("/ask")
    public String ask(@AuthenticationPrincipal Member member, @RequestBody AskRequest request) {
        List<Long> shelfIds = subscriptionRepository.findShelfIdsByMemberId(member.getId());
        List<String> connectorUrls = connectorRepository.findUrlsByMemberId(member.getId());
        return assistantClient.ask(
                new AssistantPayload(member.getId(), request.question(), shelfIds, connectorUrls));
    }

    @PostMapping("/connectors")
    public void addConnector(
            @AuthenticationPrincipal Member member, @RequestBody ConnectorRequest request) {
        connectorRepository.save(new Connector(member.getId(), request.url()));
    }

    public record AskRequest(String question) {}

    public record ConnectorRequest(String url) {}
}
