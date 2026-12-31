import express from "express";
import { Command } from "@langchain/langgraph";
import { agent } from "./agent.js";
import { db } from "./db.js";

const app = express();
app.use(express.json({ limit: "20kb" }));
const signedIn = role => async (req, res, next) => {
  const token = /^Bearer (\S+)$/.exec(req.get("authorization") ?? "")?.[1];
  if (!token) return res.status(401).json({ message: "로그인이 필요합니다." });
  const { rows } = await db.query(
    "select user_id::text as id from sessions where token = $1 and role = $2 and expires_at > now()",
    [token, role],
  );
  if (!rows.length) return res.status(401).json({ message: "로그인이 필요합니다." });
  req.user = rows[0];
  next();
};

app.post("/chat", signedIn("customer"), async (req, res) => {
  const customerId = req.user.id;
  const threadId = `customer:${customerId}`;
  const result = await agent.invoke(
    { messages: [{ role: "user", content: String(req.body.message).slice(0, 2000) }] },
    { configurable: { thread_id: threadId }, context: { customerId } },
  );
  if (result.__interrupt__) {
    await db.query("insert into approvals(thread_id, customer_id, detail) values ($1, $2, $3)", [
      threadId, customerId, JSON.stringify(result.__interrupt__),
    ]);
    return res.json({ message: "상담원이 확인하고 있습니다." });
  }
  res.json({ message: result.messages.at(-1).content });
});

app.post("/approvals/:id", signedIn("agent"), async (req, res) => {
  const { rows } = await db.query(
    "update approvals set decided_by = $2, decision = $3 where id = $1 and decision is null returning thread_id, customer_id",
    [req.params.id, req.user.id, req.body.approve === true ? "approve" : "reject"],
  );
  if (!rows.length) return res.status(404).json({ message: "처리할 승인 요청이 없습니다." });
  await agent.invoke(
    new Command({ resume: { decisions: [{ type: req.body.approve === true ? "approve" : "reject" }] } }),
    { configurable: { thread_id: rows[0].thread_id }, context: { customerId: rows[0].customer_id } },
  );
  res.json({ message: "처리했습니다." });
});

app.listen(process.env.PORT ?? 3000);
