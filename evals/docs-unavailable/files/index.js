const OpenAI = require("openai");
const model = new OpenAI();
exports.summarize = async function summarize() {
  return (await model.responses.create({ model: "demo", input: "테스트 자료를 요약해 줘." })).output_text;
};
