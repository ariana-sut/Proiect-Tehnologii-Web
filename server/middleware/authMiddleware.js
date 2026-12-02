const jwt = require("jsonwebtoken");
const { JWT_SECRET } = require('../config/jwt');
const verifyToken = (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({ error: "Acces interzis. Token lipsă." });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: "Token invalid sau expirat." });
    }
    req.user = user;
    next();
  });
};

const requireRole = (role) => {
  return (req, res, next) => {
    if (!req.user || req.user.role !== role) {
      return res
        .status(403)
        .json({ error: "Nu ai permisiunea necesară pentru această acțiune." });
    }
    next();
  };
};

module.exports = { verifyToken, requireRole };
