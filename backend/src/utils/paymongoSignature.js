const crypto = require('crypto');

const TOLERANCE_SECONDS = 300; // reject events older than 5 minutes

function parseHeader(header) {
  const parts = {};
  for (const piece of String(header || '').split(',')) {
    const [key, value] = piece.split('=');
    if (key && value) parts[key.trim()] = value.trim();
  }
  return parts;
}

// rawBody must be the exact bytes PayMongo sent (a Buffer)
function verifyPaymongoSignature(rawBody, header, secret) {
  if (!secret || !header || !Buffer.isBuffer(rawBody)) return false;

  const { t, te, li } = parseHeader(header);
  if (!t) return false;

  const ageSeconds = Math.abs(Date.now() / 1000 - Number(t));
  if (!Number.isFinite(ageSeconds) || ageSeconds > TOLERANCE_SECONDS) return false;

  const hmac = crypto.createHmac('sha256', secret);
  hmac.update(`${t}.`);
  hmac.update(rawBody);
  const expected = Buffer.from(hmac.digest('hex'));

  // te = test-mode signature, li = live-mode signature
  return [te, li].filter(Boolean).some((sig) => {
    const given = Buffer.from(sig);
    return given.length === expected.length && crypto.timingSafeEqual(given, expected);
  });
}

module.exports = { verifyPaymongoSignature };