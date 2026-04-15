const path = require('path');
const fs = require('fs');

// Cargar .env manualmente si existe (sin dependencias externas como dotenv)
const envPath = path.resolve(__dirname, '.env');
if (fs.existsSync(envPath)) {
    const envContent = fs.readFileSync(envPath, 'utf8');
    envContent.split('\n').forEach(line => {
        const [key, ...valueParts] = line.split('=');
        if (key && valueParts.length > 0) {
            const value = valueParts.join('=').trim();
            process.env[key.trim()] = value;
        }
    });
}

const PORT_PB = process.env.PORT_PB || '8093';

const PROXY_CONFIG = {
  "/pb-api": {
    "target": `http://127.0.0.1:${PORT_PB}`,
    "secure": false,
    "pathRewrite": { "^/pb-api": "" },
    "changeOrigin": true,
    "logLevel": "debug"
  },
  "/api": {
    "target": "http://127.0.0.1:8000",
    "secure": false,
    "changeOrigin": true,
    "logLevel": "debug"
  }
};

module.exports = PROXY_CONFIG;
