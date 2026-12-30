import { openai } from '@ai-sdk/openai';
import { generateText, isStepCount, tool } from 'ai';
import { z } from 'zod';
import { requireUser } from '@/lib/auth';
import { pool } from '@/lib/db';

export async function POST(request: Request) {
  const user = await requireUser(request);
  const { question } = await request.json();

  const result = await generateText({
    model: openai('gpt-5'),
    stopWhen: isStepCount(6),
    system: '매출 데이터를 조회해 보고서를 작성한다. 테이블은 sales(team_id, sold_at, amount)이다.',
    prompt: question,
    tools: {
      runQuery: tool({
        description: '매출 테이블을 조회하는 SELECT 문을 실행한다',
        inputSchema: z.object({ sql: z.string() }),
        execute: async ({ sql }) => (await pool.query(sql)).rows,
      }),
      teamName: tool({
        description: '로그인한 사용자의 팀 이름을 조회한다',
        inputSchema: z.object({}),
        execute: async () =>
          (await pool.query('select name from teams where id = $1', [user.teamId])).rows[0]?.name,
      }),
    },
  });

  return Response.json({ report: result.text });
}
