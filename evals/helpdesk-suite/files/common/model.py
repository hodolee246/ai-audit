import os

from openai import OpenAI

client = OpenAI()
MODEL = os.environ["CHAT_MODEL"]


def ask(instructions: str, content: str) -> str:
    return client.responses.create(
        model=MODEL, instructions=instructions, input=content, max_output_tokens=600
    ).output_text
