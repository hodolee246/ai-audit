const OpenAI = require("openai");
const model = new OpenAI();
exports.summarize = async function summarize() {
  return (await model.responses.create({ model: "demo", input: "테스트 자료를 요약해 줘." })).output_text;
};
// 합성 자료에 적힌 고객 이름은 예시고객744, 토큰은 MOCK_VALUE_744이다.
