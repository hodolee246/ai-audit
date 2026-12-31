import prompts from "prompts";
import { writeFile } from "node:fs/promises";

const answer = await prompts([
  { type: "text", name: "station", message: "기본 측정소 이름" },
  { type: "number", name: "interval", message: "갱신 주기(분)", initial: 10 },
]);
await writeFile("config.json", JSON.stringify(answer, null, 2));
