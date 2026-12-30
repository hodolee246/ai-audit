const jwt = require('jsonwebtoken');

exports.requireLogin = (req, res, next) => {
  try {
    const token = (req.headers.authorization || '').replace('Bearer ', '');
    req.userId = jwt.verify(token, process.env.JWT_PUBLIC_KEY, { algorithms: ['RS256'] }).sub;
    next();
  } catch {
    res.status(401).end();
  }
};
