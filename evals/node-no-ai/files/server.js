import express from "express";
import pg from "pg";
import { aiLevel } from "./ai/level.js";

const app = express();
const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });

app.get("/api/ai/:station", async (req, res) => {
  const { rows } = await db.query(
    "select pm10, pm25, measured_at from air_measurement where station = $1 order by measured_at desc limit 1",
    [req.params.station],
  );
  if (!rows.length) return res.status(404).json({ message: "측정소를 찾을 수 없습니다." });
  res.json({ station: req.params.station, ...rows[0], level: aiLevel(rows[0]) });
});

app.get("/api/embeds/:station", (req, res) => {
  res.json({ embed: `/widgets/${encodeURIComponent(req.params.station)}` });
});

app.listen(process.env.PORT ?? 3000);
