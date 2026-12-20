const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

// SSL settings for hosted databases (e.g. Supabase). Certificate verification
// always stays on: point DB_SSL_CA at the provider's CA certificate.
function sslConfig() {
  if (process.env.DB_SSL_CA) {
    const caPath = path.resolve(__dirname, '..', process.env.DB_SSL_CA);
    if (fs.existsSync(caPath)) {
      return { ca: fs.readFileSync(caPath, 'utf8') };
    }
    console.warn(`⚠️  DB_SSL_CA file not found: ${caPath} (verifying against system certificates instead)`);
    return true;
  }
  if (process.env.DB_SSL === 'true') return true;
  return undefined;
}

// pg lets SSL options in the URL (e.g. ?sslmode=require) replace the ssl
// object, which would drop the CA certificate. When .env configures SSL,
// remove those URL options so the settings above are the ones used.
const URL_SSL_PARAMS = ['sslmode', 'ssl', 'sslrootcert', 'sslcert', 'sslkey', 'uselibpqcompat'];

function withoutUrlSslParams(url) {
  const [base, query] = url.split('?');
  if (!query) return url;
  const kept = query
    .split('&')
    .filter((pair) => pair && !URL_SSL_PARAMS.includes(pair.split('=')[0].toLowerCase()));
  return kept.length ? `${base}?${kept.join('&')}` : base;
}

// DATABASE_URL (when set and not empty) wins over the individual DB_* settings
const ssl = sslConfig();
const connectionString = process.env.DATABASE_URL && ssl
  ? withoutUrlSslParams(process.env.DATABASE_URL)
  : process.env.DATABASE_URL;

const pool = new Pool(
  connectionString
    ? { connectionString, ssl }
    : {
        host: process.env.DB_HOST || 'localhost',
        port: process.env.DB_PORT || 5432,
        database: process.env.DB_NAME || 'myapp',
        user: process.env.DB_USER || 'postgres',
        password: process.env.DB_PASSWORD || 'postgres',
        ssl,
      }
);

pool.on('connect', () => {
  console.log('📦 Connected to PostgreSQL database');
});

pool.on('error', (err) => {
  console.error('PostgreSQL pool error:', err);
});

module.exports = pool;
