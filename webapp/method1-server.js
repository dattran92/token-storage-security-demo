/**
 * Method 1 static server — port 3011
 *
 * Just serves the Method 1 SPA files. No logic here.
 * The SPA talks directly to the API server on port 3010.
 */

const express = require('express');
const path = require('path');

const app = express();

app.use(express.static(path.join(__dirname, 'method1')));

app.listen(3011, () => {
  console.log('[Method 1] SPA running on http://localhost:3011');
});
