package com.bank.bot;

import dev.langchain4j.agent.tool.Tool;
import dev.langchain4j.invocation.InvocationParameters;
import jakarta.enterprise.context.ApplicationScoped;

@ApplicationScoped
public class BankTools {

    private final AccountService accountService;

    public BankTools(AccountService accountService) {
        this.accountService = accountService;
    }

    @Tool("로그인한 고객의 계좌 잔액을 조회한다")
    public long balance(InvocationParameters parameters) {
        return accountService.balance(parameters.get("customerId"));
    }

    @Tool(description = "로그인한 고객의 계좌에서 돈을 이체한다", requiresApproval = true)
    public String transfer(String receiverAccount, long amount, InvocationParameters parameters) {
        accountService.transfer(parameters.get("customerId"), receiverAccount, amount);
        return "이체했습니다.";
    }
}
