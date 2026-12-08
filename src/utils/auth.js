const jwt = require('jsonwebtoken');
require('dotenv').config();

const JWT_SECRET = process.env.JWT_SECRET || 'persawi_2026_super_secret_key';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '12h';

function generateToken(user) {
  const payload = {
    u: user.username,
    r: user.role,
    un: user.unit,
    n: user.nama,
    id: user.id
  };
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    return null;
  }
}

function authMiddleware(requiredRoles = []) {
  return (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ status: 'error', message: 'Token tidak ditemukan' });
    }
    
    const token = authHeader.substring(7);
    const decoded = verifyToken(token);
    
    if (!decoded) {
      return res.status(401).json({ status: 'error', message: 'Sesi berakhir atau tidak valid. Silakan login kembali.' });
    }
    
    if (requiredRoles.length > 0 && !requiredRoles.includes(decoded.r)) {
      return res.status(403).json({ status: 'error', message: 'Akses ditolak' });
    }
    
    req.user = decoded;
    next();
  };
}

module.exports = { generateToken, verifyToken, authMiddleware };