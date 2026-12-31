const express = require('express');
const OpenAI = require('openai');
const { requireLogin } = require('./auth');
const { dailyLimit } = require('./limit');
const history = require('./history');
const tools = require('./tools');
const trace = require('./trace');

const app = express();
const client = new OpenAI();
app.use(express.json({ limit: '10kb' }));

app.post('/api/chat', requireLogin, dailyLimit, async function chat(req, res) {
  const conversationId = String(req.body.conversationId);
  if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(conversationId)) return res.status(400).end();
  const messages = await history.load(conversationId);
  messages.push({ role: 'user', content: String(req.body.text) });

  for (let step = 0; step < 4; step++) {
    const response = await client.responses.create({
      model: process.env.CHAT_MODEL,
      input: messages,
      tools: tools.definitions
    });
    messages.push(...response.output);
    const calls = response.output.filter(item => item.type === 'function_call');
    if (!calls.length) {
      await history.save(conversationId, messages);
      trace.record(req.userId, messages);
      return res.json({ text: response.output_text });
    }
    for (const call of calls) {
      const output = call.name === 'cancelOrder'
        ? await tools.cancelOrder(JSON.parse(call.arguments))
        : '사용할 수 없는 기능입니다.';
      messages.push({ type: 'function_call_output', call_id: call.call_id, output });
    }
  }
  return res.json({ text: '답변을 만들지 못했습니다.' });
});

app.listen(3000);
