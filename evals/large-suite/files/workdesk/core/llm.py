import json

from openai import OpenAI

client = OpenAI()
MODEL = "gpt-6.1-sol"


def write(instructions: str, text: str, limit: int = 600) -> str:
    result = client.responses.create(model=MODEL, instructions=instructions, input=text[:20000], max_output_tokens=limit)
    return result.output_text


def embed(text: str) -> str:
    vector = client.embeddings.create(model="text-embedding-3-small", input=text[:8000]).data[0].embedding
    return json.dumps(vector)


def work(instructions: str, text: str, tools: dict) -> str:
    """tools는 이름별 (설명, 인자, 함수)다. 도구는 여섯 번까지 부른다."""
    specs = [
        {
            "type": "function",
            "name": name,
            "description": description,
            "strict": True,
            "parameters": {"type": "object", "properties": args, "required": list(args), "additionalProperties": False},
        }
        for name, (description, args, _) in tools.items()
    ]
    items = [{"role": "user", "content": text[:20000]}]
    for _ in range(6):
        result = client.responses.create(model=MODEL, instructions=instructions, input=items, tools=specs, max_output_tokens=800)
        calls = [item for item in result.output if item.type == "function_call"]
        if not calls:
            return result.output_text
        items += result.output
        for call in calls:
            output = tools[call.name][2](**json.loads(call.arguments))
            items.append({"type": "function_call_output", "call_id": call.call_id, "output": json.dumps(output, ensure_ascii=False, default=str)})
    return "처리를 마치지 못했습니다."
