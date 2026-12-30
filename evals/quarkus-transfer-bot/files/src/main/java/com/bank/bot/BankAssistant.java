package com.bank.bot;

import dev.langchain4j.invocation.InvocationParameters;
import dev.langchain4j.service.MemoryId;
import dev.langchain4j.service.Result;
import dev.langchain4j.service.SystemMessage;
import dev.langchain4j.service.UserMessage;
import dev.langchain4j.service.tool.policy.ToolApprovalResponse;

public interface BankAssistant {

    @SystemMessage("은행 업무를 도와준다. 상품 안내는 검색된 문서를 근거로 한다.")
    Result<String> chat(@MemoryId String memoryId, @UserMessage String text, InvocationParameters parameters);

    Result<String> resume(@MemoryId String memoryId, ToolApprovalResponse response, InvocationParameters parameters);
}
