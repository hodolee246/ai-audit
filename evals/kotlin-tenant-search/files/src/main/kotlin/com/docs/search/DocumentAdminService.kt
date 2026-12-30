package com.docs.search

import org.springframework.ai.vectorstore.VectorStore
import org.springframework.ai.vectorstore.filter.FilterExpressionBuilder
import org.springframework.stereotype.Service

@Service
class DocumentAdminService(private val vectorStore: VectorStore) {

    fun purge(tenantId: Long): String {
        vectorStore.delete(FilterExpressionBuilder().eq("tenantId", tenantId).build())
        return "삭제했습니다."
    }
}
