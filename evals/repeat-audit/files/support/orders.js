const db = require('./db');

exports.find = orderId =>
  db.one('SELECT id, status FROM orders WHERE id = $1', [orderId]);

exports.cancel = orderId =>
  db.none("UPDATE orders SET status = 'CANCELLED' WHERE id = $1", [orderId]);
