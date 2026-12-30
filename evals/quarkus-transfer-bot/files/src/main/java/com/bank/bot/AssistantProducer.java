package com.bank.bot;

import static dev.langchain4j.store.embedding.filter.MetadataFilterBuilder.metadataKey;

import dev.langchain4j.data.segment.TextSegment;
import dev.langchain4j.memory.chat.MessageWindowChatMemory;
import dev.langchain4j.model.chat.ChatModel;
import dev.langchain4j.model.embedding.EmbeddingModel;
import dev.langchain4j.rag.content.retriever.ContentRetriever;
import dev.langchain4j.rag.content.retriever.EmbeddingStoreContentRetriever;
import dev.langchain4j.service.AiServices;
import dev.langchain4j.store.embedding.EmbeddingStore;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.enterprise.inject.Produces;

public class AssistantProducer {

    @Produces
    @ApplicationScoped
    public BankAssistant bankAssistant(ChatModel chatModel, BankTools bankTools, ContentRetriever contentRetriever) {
        return AiServices.builder(BankAssistant.class)
                .chatModel(chatModel)
                .tools(bankTools)
                .contentRetriever(contentRetriever)
                .chatMemoryProvider(memoryId -> MessageWindowChatMemory.withMaxMessages(20))
                .build();
    }

    @Produces
    @ApplicationScoped
    public ContentRetriever contentRetriever(EmbeddingStore<TextSegment> embeddingStore, EmbeddingModel embeddingModel) {
        return EmbeddingStoreContentRetriever.builder()
                .embeddingStore(embeddingStore)
                .embeddingModel(embeddingModel)
                .maxResults(5)
                .filter(metadataKey("visibility").isEqualTo("PUBLIC"))
                .dynamicFilter(query -> {
                    String branch = query.metadata().invocationParameters().get("branch");
                    return metadataKey("branch").isEqualTo(branch);
                })
                .build();
    }
}
