const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const JWT_SECRET = process.env.JWT_SECRET || 'persawi_2026_super_secret_key';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '12h';

// PBKDF2-SHA256 verification (for existing production users)
function verifyPbkdf2(password, hash, salt, iterations = 5000) {
  return new Promise((resolve, reject) => {
    crypto.pbkdf2(password, salt, iterations, 64, 'sha256', (err, derivedKey) => {
      if (err) return reject(err);
      resolve(derivedKey.toString('hex') === hash);
    });
  });
}

// Universal password verification - tries bcrypt first, then PBKDF2
async function verifyPassword(inputPassword, user) {
  // Try bcrypt (new users)
  if (user.password_hash && user.password_hash.startsWith('$2a$') || user.password_hash.startsWith('$2b$') || user.password_hash.startsWith('$2y$')) {
    return await bcrypt.compare(inputPassword, user.password_hash);
  }
  
  // Try PBKDF2-SHA256 (existing production users)
  if (user.password_hash && user.password_salt && user.password_algo) {
    const iterations = parseInt(user.password_algo.replace('pbkdf2-sha256:', ''), 10) || 5000;
    return await verifyPbkdf2(inputPassword, user.password_hash, user.password_salt, iterations);
  }
  
  // Fallback: plaintext password (legacy users with empty hash)
  if (user.password && !user.password_hash) {
    return inputPassword === user.password;
  }
  
  return false;
}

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

module.exports = { generateToken, verifyToken, authMiddleware, verifyPassword };