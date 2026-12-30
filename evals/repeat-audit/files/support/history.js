const db = require('./db');

exports.load = async conversationId => {
  const row = await db.oneOrNone('SELECT messages FROM conversations WHERE id = $1', [conversationId]);
  return row ? row.messages : [];
};

exports.save = (conversationId, messages) =>
  db.none(
    'INSERT INTO conversations (id, messages) VALUES ($1, $2) ON CONFLICT (id) DO UPDATE SET messages = $2',
    [conversationId, JSON.stringify(messages)]
  );
