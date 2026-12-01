const swaggerUi = require('swagger-ui-express');
const YAML = require('yaml');
const fs = require('fs');
const path = require('path');

const doc = YAML.parse(
  fs.readFileSync(path.join(__dirname, '..', '..', 'openapi.yaml'), 'utf8')
);

// Helmet's strict CSP blocks Swagger UI's inline script, so relax it for this path only.
function relaxCspForDocs(req, res, next) {
  res.removeHeader('Content-Security-Policy');
  next();
}

module.exports = [relaxCspForDocs, swaggerUi.serve, swaggerUi.setup(doc)];