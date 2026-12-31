import express from "express";
import { openai } from "@ai-sdk/openai";
import { generateText, isStepCount, tool } from "ai";
import { z } from "zod";
import { findMember } from "./members.js";
import { requireLogin } from "./session.js";

const app = express();
app.use(express.json({ limit: "10kb" }));

const memberLookup = tool({
  description: "회원 번호로 회원의 연락처와 등급을 조회한다",
  inputSchema: z.object({ memberNo: z.number().int() }),
  execute: ({ memberNo }) => findMember(memberNo),
});

app.post("/chat", requireLogin, async (req, res) => {
  const result = await generateText({
    model: openai("gpt-6.1-sol"),
    system: "회원 문의에 답한다.",
    prompt: String(req.body.message).slice(0, 1000),
    tools: { memberLookup },
    stopWhen: isStepCount(4),
    maxOutputTokens: 500,
  });
  res.json({ answer: result.text });
});

app.listen(process.env.PORT ?? 3000);
