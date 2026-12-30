const db = require('./db');

exports.dailyLimit = async (req, res, next) => {
  const { count } = await db.one(
    `INSERT INTO daily_usage (user_id, day, count) VALUES ($1, CURRENT_DATE, 1)
     ON CONFLICT (user_id, day) DO UPDATE SET count = daily_usage.count + 1
     RETURNING count`,
    [req.userId]
  );
  if (count > 50) return res.status(429).end();
  next();
};
