/**
 * Method 3 static server — port 3013
 *
 * Serves the Method 3 SPA. No logic here.
 * The SPA stores the JWT in a client-side cookie and calls the API directly.
 */

const express = require('express');
const path    = require('path');

const app = express();

app.use(express.static(path.join(__dirname, 'method3')));

app.listen(3013, () => {
  console.log('[Method 3] SPA running on http://localhost:3013');
});
