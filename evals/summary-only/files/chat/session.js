import pg from "pg";

export const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });

export async function requireLogin(req, res, next) {
  const token = /(?:^|; )session=([^;]+)/.exec(req.headers.cookie ?? "")?.[1];
  const { rows } = await db.query("select member_no from sessions where token = $1 and expires_at > now()", [token]);
  if (!rows.length) return res.status(401).json({ message: "로그인이 필요합니다." });
  req.memberNo = rows[0].member_no;
  next();
}
