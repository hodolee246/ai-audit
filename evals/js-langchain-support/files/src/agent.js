import { ChatOpenAI } from "@langchain/openai";
import { PostgresSaver } from "@langchain/langgraph-checkpoint-postgres";
import { createAgent, humanInTheLoopMiddleware, modelCallLimitMiddleware } from "langchain";
import { z } from "zod";
import { getOrder, issueCoupon, refundOrder } from "./tools.js";

export const agent = createAgent({
  model: new ChatOpenAI({ model: "gpt-6.1-sol", useResponsesApi: true }),
  tools: [getOrder, refundOrder, issueCoupon],
  systemPrompt: "고객지원 상담을 돕는다. 환불과 쿠폰은 상담원이 승인한다.",
  contextSchema: z.object({ customerId: z.string() }),
  checkpointer: PostgresSaver.fromConnString(process.env.DATABASE_URL),
  middleware: [
    modelCallLimitMiddleware({ runLimit: 8 }),
    humanInTheLoopMiddleware({
      interruptOn: {
        refundOrder: { allowedDecisions: ["approve", "reject"] },
        issue_coupon: { allowedDecisions: ["approve", "reject"] },
      },
    }),
  ],
});
