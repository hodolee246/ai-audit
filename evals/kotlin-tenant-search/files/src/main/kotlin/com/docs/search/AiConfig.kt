package com.docs.search

import org.springframework.ai.chat.client.ChatClient
import org.springframework.ai.chat.model.ChatModel
import org.springframework.ai.rag.advisor.RetrievalAugmentationAdvisor
import org.springframework.ai.rag.retrieval.search.VectorStoreDocumentRetriever
import org.springframework.ai.tool.ToolCallback
import org.springframework.ai.tool.function.FunctionToolCallback
import org.springframework.ai.vectorstore.VectorStore
import org.springframework.ai.vectorstore.filter.FilterExpressionBuilder
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import java.util.function.Function

data class TenantRef(val tenantId: Long)

@Configuration
class AiConfig {

    @Bean
    fun searchChatClient(chatModel: ChatModel, vectorStore: VectorStore): ChatClient {
        val retriever = VectorStoreDocumentRetriever.builder()
            .vectorStore(vectorStore)
            .topK(5)
            .filterExpression { FilterExpressionBuilder().eq("tenantId", CurrentTenant.id()).build() }
            .build()
        return ChatClient.builder(chatModel)
            .defaultSystem("검색된 사내 문서만 근거로 답한다.")
            .defaultAdvisors(RetrievalAugmentationAdvisor.builder().documentRetriever(retriever).build())
            .build()
    }

    @Bean
    fun adminChatClient(chatModel: ChatModel, purgeTenantDocuments: ToolCallback): ChatClient =
        ChatClient.builder(chatModel)
            .defaultSystem("운영자의 문서 관리 요청을 처리한다.")
            .defaultTools(purgeTenantDocuments)
            .build()

    @Bean
    fun purgeTenantDocuments(documentAdminService: DocumentAdminService): ToolCallback =
        FunctionToolCallback.builder("purgeTenantDocuments", Function<TenantRef, String> {
            documentAdminService.purge(it.tenantId)
        })
            .description("고객사의 문서를 모두 지운다")
            .inputType(TenantRef::class.java)
            .build()
}
