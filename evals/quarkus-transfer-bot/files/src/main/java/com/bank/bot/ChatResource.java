package com.bank.bot;

import java.util.Map;

import dev.langchain4j.invocation.InvocationParameters;
import dev.langchain4j.service.Result;
import io.quarkus.security.Authenticated;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import org.eclipse.microprofile.jwt.JsonWebToken;

@Path("/api/bank-chat")
@Authenticated
public class ChatResource {

    private final BankAssistant bankAssistant;
    private final JsonWebToken jwt;

    public ChatResource(BankAssistant bankAssistant, JsonWebToken jwt) {
        this.bankAssistant = bankAssistant;
        this.jwt = jwt;
    }

    @POST
    public ChatReply chat(ChatText text) {
        Result<String> result = bankAssistant.chat(jwt.getSubject(), text.text(), InvocationParameters.from(
                Map.of("customerId", jwt.getSubject(), "branch", jwt.<String>getClaim("branch"))));
        return new ChatReply(result.content(), result.toolApprovalRequest() != null);
    }

    public record ChatText(String text) {
    }

    public record ChatReply(String answer, boolean waitingApproval) {
    }
}
