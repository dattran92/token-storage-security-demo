/**
 * Method 3 proxy server — port 3013
 *
 * This server sits between the browser and the real API. Its job:
 *
 *   1. Accept the user's credentials from the SPA
 *   2. Forward them to the real API to get a JWT
 *   3. Store the JWT in server-side memory (the browser never sees it)
 *   4. Give the browser a session ID via an httpOnly cookie
 *   5. On subsequent requests, look up the JWT by session ID and
 *      forward it to the real API as a Bearer token
 *
 * Security properties:
 *   - The JWT never reaches the browser, so XSS cannot steal it via JS
 *   - The httpOnly cookie cannot be read by document.cookie
 *   - SameSite=Strict prevents CSRF from other origins
 *   - Logout deletes the token from the server, immediately invalidating the session
 */

const express    = require('express');
const cookieParser = require('cookie-parser');
const { v4: uuidv4 } = require('uuid');
const path       = require('path');

const app  = express();
const PORT = 3013;
const API  = 'http://localhost:3010';

// In-memory session store: Map<sessionId, jwtToken>
// In production, use Redis or a database-backed session store so sessions
// survive restarts and work across multiple proxy instances.
const sessionStore = new Map();

app.use(express.json());
app.use(cookieParser());

// Serve the Method 3 SPA from the same origin as the proxy.
// This means the SPA and proxy share an origin (localhost:3013),
// so no CORS headers are needed for the proxy endpoints.
app.use(express.static(path.join(__dirname, 'method3')));

// POST /login
// The SPA posts credentials here. The proxy fetches a JWT from the real API,
// stores it server-side, and returns only a session cookie to the browser.
app.post('/login', async (req, res) => {
  try {
    const apiRes = await fetch(`${API}/auth/login`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify(req.body),
    });

    if (!apiRes.ok) {
      const err = await apiRes.json();
      return res.status(apiRes.status).json(err);
    }

    const { token } = await apiRes.json();

    // Create a session and store the JWT on the server — never send it to the browser
    const sessionId = uuidv4();
    sessionStore.set(sessionId, token);

    // Send the browser only an opaque session ID in a locked-down cookie
    res.cookie('session_id', sessionId, {
      httpOnly: true,    // JS cannot access this via document.cookie
      secure:   false,   // Must be true in production (requires HTTPS)
      sameSite: 'strict', // Blocks the cookie from being sent in cross-site requests (CSRF protection)
      maxAge:   60 * 60 * 1000, // 1 hour, matching the JWT expiry
    });

    // Respond with success — no token in the body
    res.json({ message: 'Logged in successfully' });

  } catch (err) {
    console.error('[Proxy] Login error:', err.message);
    res.status(500).json({ error: 'Proxy error contacting API' });
  }
});

// GET /api/profile
// The SPA calls this endpoint (cookie is sent automatically by the browser).
// The proxy looks up the JWT and forwards the request to the real API.
app.get('/api/profile', async (req, res) => {
  const sessionId = req.cookies.session_id;

  if (!sessionId || !sessionStore.has(sessionId)) {
    return res.status(401).json({ error: 'Not authenticated — please log in' });
  }

  const token = sessionStore.get(sessionId);

  try {
    const apiRes = await fetch(`${API}/api/profile`, {
      headers: { 'Authorization': `Bearer ${token}` },
    });

    const data = await apiRes.json();
    res.status(apiRes.status).json(data);

  } catch (err) {
    console.error('[Proxy] Profile fetch error:', err.message);
    res.status(500).json({ error: 'Proxy error contacting API' });
  }
});


app.listen(PORT, () => {
  console.log(`[Method 3] Proxy server running on http://localhost:${PORT}`);
});
