package com.hr.guide

import org.springframework.ai.chat.client.ChatClient
import org.springframework.ai.chat.model.ChatModel
import org.springframework.ai.session.SessionService
import org.springframework.ai.session.advisor.SessionAdvisors
import org.springframework.ai.vectorstore.SearchRequest
import org.springframework.ai.vectorstore.VectorStore
import org.springframework.stereotype.Service

@Service
class GuideService(
    chatModel: ChatModel,
    sessionService: SessionService,
    leaveTools: LeaveTools,
    private val vectorStore: VectorStore,
) {

    private val chatClient = ChatClient.builder(chatModel)
        .defaultSystem("사내 인사 규정을 안내한다.")
        .defaultAdvisors(SessionAdvisors.builder(sessionService).build())
        .defaultTools(leaveTools)
        .build()

    fun answer(employee: Employee, topic: String, question: String): String? {
        val documents = vectorStore.similaritySearch(
            SearchRequest.builder()
                .query(question)
                .filterExpression("companyId == ${employee.companyId}")
                .topK(4)
                .build(),
        )
        return chatClient.prompt()
            .user { it.text("규정:\n{rules}\n\n질문: {question}")
                .param("rules", documents.joinToString("\n") { document -> document.text.orEmpty() })
                .param("question", question) }
            .advisors(SessionAdvisors.session("${employee.id}:$topic"))
            .toolContext(mapOf("employeeId" to employee.id))
            .call()
            .content()
    }
}

data class Employee(val id: Long, val companyId: Long)
