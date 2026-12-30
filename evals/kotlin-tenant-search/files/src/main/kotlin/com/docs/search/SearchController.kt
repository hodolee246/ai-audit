package com.docs.search

import org.springframework.ai.chat.client.ChatClient
import org.springframework.ai.rag.retrieval.search.VectorStoreDocumentRetriever
import org.springframework.beans.factory.annotation.Qualifier
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RestController

enum class Category { CONTRACT, MANUAL, NOTICE }

data class SearchRequestBody(val question: String, val category: Category?)

data class SearchReply(val answer: String?)

@RestController
class SearchController(@Qualifier("searchChatClient") private val chatClient: ChatClient) {

    @PostMapping("/api/search")
    fun search(@RequestBody body: SearchRequestBody): SearchReply {
        val prompt = chatClient.prompt().user(body.question)
        if (body.category != null) {
            prompt.advisors {
                it.param(VectorStoreDocumentRetriever.FILTER_EXPRESSION, "category == '${body.category.name}'")
            }
        }
        return SearchReply(prompt.call().content())
    }
}

@RestController
class AdminController(@Qualifier("adminChatClient") private val chatClient: ChatClient) {

    @PostMapping("/admin/assistant")
    fun ask(@RequestBody body: SearchRequestBody): SearchReply =
        SearchReply(chatClient.prompt().user(body.question).call().content())
}
