// Jest setup file - runs before all tests
// Set required environment variables for testing

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_key_for_testing_min_16_chars';
process.env.PORT = '5000';
process.env.DB_HOST = 'localhost';
process.env.DB_PORT = '3306';
process.env.DB_USER = 'test_user';
process.env.DB_PASSWORD = 'test_password';
process.env.DB_NAME = 'test_db';
process.env.JWT_EXPIRES_IN = '24h';
process.env.MAX_FILE_SIZE = '5242880';
process.env.RATE_LIMIT_WINDOW_MS = '900000';
process.env.RATE_LIMIT_MAX = '1000';
process.env.ENABLE_RATE_LIMIT = 'false';
process.env.CORS_ORIGIN = 'http://localhost:3000';
