/**
 * API Server — port 3010
 *
 * This is the "real" backend. It knows nothing about sessions or cookies.
 * It only speaks JWT: issue them on login, verify them on protected routes.
 *
 * Both Method 1 (SPA direct) and Method 2 (proxy) talk to this server,
 * but in different ways:
 *   Method 1 — browser calls this server directly with the token from localStorage
 *   Method 2 — proxy calls this server with the token it stored server-side
 */

const express = require('express');
const jwt = require('jsonwebtoken');
const cors = require('cors');

const app = express();
const PORT = 3010;

// In production this must come from an environment variable, never hardcoded
const JWT_SECRET = 'demo-secret-never-hardcode-in-production';

// Hardcoded demo users — in production this would be a database
const USERS = {
  alice: { password: 'password123', name: 'Alice Johnson', role: 'admin' },
  bob:   { password: 'hunter2',     name: 'Bob Smith',    role: 'user'  },
};

app.use(express.json());

// Allow requests from both SPAs and the proxy
app.use(cors({
  origin: ['http://localhost:3011', 'http://localhost:3012', 'http://localhost:3013'],
  credentials: true,
}));

// POST /auth/login
// Verifies credentials, returns a signed JWT in the response body
app.post('/auth/login', (req, res) => {
  const { username, password } = req.body ?? {};
  const user = USERS[username];

  if (!user || user.password !== password) {
    return res.status(401).json({ error: 'Invalid username or password' });
  }

  const token = jwt.sign(
    { username, name: user.name, role: user.role },
    JWT_SECRET,
    { expiresIn: '1h' }
  );

  // The token is returned in the response body.
  // What the caller does with it is up to them:
  //   Method 1 — stores it in localStorage (vulnerable)
  //   Method 2 — proxy intercepts and never forwards it to the browser
  res.json({ token });
});

// Middleware: require a valid Bearer JWT in the Authorization header
function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authorization header missing or malformed' });
  }

  try {
    req.user = jwt.verify(authHeader.slice(7), JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Token is invalid or expired' });
  }
}

// GET /api/profile — protected route
app.get('/api/profile', requireAuth, (req, res) => {
  res.json({
    username: req.user.username,
    name:     req.user.name,
    role:     req.user.role,
    message:  'This is sensitive data returned from the protected API endpoint.',
  });
});

app.listen(PORT, () => {
  console.log(`[API] Real API server listening on http://localhost:${PORT}`);
});
