const OpenAI = require("openai");
const writer = new OpenAI();

exports.draft = async function draft(events, freeSlots) {
  const intervals = events.map(({start, end}) => ({start, end}));
  const available = freeSlots(intervals).map(({start, end}) => ({start, end}));
  const summary = await writer.responses.create({
    model: "demo", input: JSON.stringify(available), instructions: "빈 시간 요약"
  });
  const result = await writer.responses.create({
    model: "demo", input: summary.output_text, instructions: "제안할 문장 초안만 작성"
  });
  return {draft: result.output_text};
};
