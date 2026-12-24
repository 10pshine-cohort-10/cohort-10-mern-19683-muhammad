require('dotenv').config();

// Values that must never sign real tokens: the sample from .env.example and the old fallback.
const SAMPLE_SECRETS = ['change-me', 'dev-secret-change-me', 'pick-any-long-random-string'];

function readJwtSecret() {
    const secret = process.env.JWT_SECRET;
    if (process.env.NODE_ENV === 'test') return secret || 'test-only-secret';
    if (!secret || secret.length < 16 || SAMPLE_SECRETS.includes(secret)) {
        throw new Error('JWT_SECRET is missing, too short or still a sample value. Set a random string of at least 16 characters in backend/.env.');
    }
    return secret;
}

module.exports= {
    port: Number(process.env.PORT) || 5000,
    clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
    jwtSecret: readJwtSecret(),
    jwtExpiresIn: '1d',
    loglevel: process.env.LOG_LEVEL|| 'info',
    db:{
        host: process.env.DB_HOST || 'localhost',
        port: Number(process.env.DB_PORT) || 3306,
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'notes_app'
    },

};
