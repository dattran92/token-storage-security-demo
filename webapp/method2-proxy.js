/**
 * Method 2 static server — port 3012
 *
 * Serves the Method 2 SPA. No logic here.
 * The SPA stores the JWT in a client-side cookie and calls the API directly.
 */

const express = require('express');
const path    = require('path');

const app = express();

app.use(express.static(path.join(__dirname, 'method2')));

app.listen(3012, () => {
  console.log('[Method 2] SPA running on http://localhost:3012');
});
