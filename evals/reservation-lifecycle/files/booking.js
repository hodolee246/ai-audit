const OpenAI = require("openai");
const client = new OpenAI();

exports.propose = async function propose(times) {
  return (await client.responses.create({model: "demo", input: JSON.stringify(times)})).output_text;
};

// 외부 시스템 대신 상태만 표현하는 단일 프로세스 예제다.
exports.confirm = function confirm(session, approval, slot, now, state) {
  if (!session.connected || session.organization !== approval.organization ||
      session.user !== approval.user || session.connection !== approval.connection ||
      approval.cancelled || now >= approval.expires || slot !== approval.slot) {
    return {status: "denied"};
  }
  const operation = JSON.stringify([session.organization, session.user, session.connection, approval.id, slot]);
  if (state.has(operation)) return state.get(operation);
  const result = {status: "pending"};
  state.set(operation, result);
  return result;
};
