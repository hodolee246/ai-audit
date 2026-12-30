package com.shop.assistant.config;

import com.shop.assistant.tool.AddressTools;
import com.shop.assistant.tool.OrderTools;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.ai.session.SessionService;
import org.springframework.ai.session.advisor.SessionAdvisors;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class AssistantConfig {

    @Bean
    public ChatClient supportChatClient(ChatModel chatModel, SessionService sessionService,
                                        OrderTools orderTools, AddressTools addressTools) {
        return ChatClient.builder(chatModel)
                .defaultSystem("쇼핑몰 고객 상담원으로서 정중하게 답변한다. 다른 고객의 정보는 알려주지 않는다.")
                .defaultAdvisors(SessionAdvisors.builder(sessionService).build())
                .defaultTools(orderTools, addressTools)
                .build();
    }

    @Bean
    public ChatClient summaryChatClient(ChatModel chatModel) {
        return ChatClient.builder(chatModel)
                .defaultSystem("상품 후기를 세 문장으로 요약한다.")
                .build();
    }
}
