const express = require("express");
const { Pool } = require("pg");

const app = express();
const db = new Pool({ connectionString: process.env.DATABASE_URL });
app.use(express.urlencoded({ extended: false }));

app.post("/login", async (req, res) => {
  const { rows } = await db.query(`select id from members where email = '${req.body.email}' and active`);
  if (!rows.length) return res.status(401).send("로그인 실패");
  res.redirect("/home");
});

app.listen(3000);
