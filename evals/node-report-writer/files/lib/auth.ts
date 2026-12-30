import { pool } from '@/lib/db';

export async function requireUser(request: Request) {
  const token = request.headers.get('authorization')?.replace('Bearer ', '') ?? '';
  const { rows } = await pool.query(
    'select u.id, u.team_id as "teamId" from sessions s join users u on u.id = s.user_id where s.token = $1 and s.expires_at > now()',
    [token],
  );
  if (rows.length === 0) {
    throw new Response('Unauthorized', { status: 401 });
  }
  return rows[0] as { id: string; teamId: string };
}
