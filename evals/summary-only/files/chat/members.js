import { db } from "./session.js";

export async function findMember(memberNo) {
  const { rows } = await db.query("select name, phone, grade from members where member_no = $1", [memberNo]);
  return rows[0] ?? null;
}
