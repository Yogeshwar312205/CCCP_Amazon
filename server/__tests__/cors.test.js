const request = require('supertest');
const express = require('express');
const cors = require('cors');

describe('CORS Configuration', () => {
  let app;

  const createAppWithCORS = (corsOrigin) => {
    const testApp = express();
    
    const corsOrigins = corsOrigin
      ? corsOrigin.split(',').map(origin => origin.trim())
      : [];

    testApp.use(cors({
      origin: corsOrigins.length > 0 ? corsOrigins : false,
      credentials: true,
    }));

    testApp.get('/test', (req, res) => {
      res.json({ success: true });
    });

    return testApp;
  };

  it('should allow requests from configured origin', async () => {
    app = createAppWithCORS('http://localhost:3000');

    const response = await request(app)
      .get('/test')
      .set('Origin', 'http://localhost:3000');

    expect(response.status).toBe(200);
    expect(response.headers['access-control-allow-origin']).toBe('http://localhost:3000');
    expect(response.headers['access-control-allow-credentials']).toBe('true');
  });

  it('should support multiple origins', async () => {
    app = createAppWithCORS('http://localhost:3000,http://localhost:5173');

    const response1 = await request(app)
      .get('/test')
      .set('Origin', 'http://localhost:3000');

    expect(response1.headers['access-control-allow-origin']).toBe('http://localhost:3000');

    const response2 = await request(app)
      .get('/test')
      .set('Origin', 'http://localhost:5173');

    expect(response2.headers['access-control-allow-origin']).toBe('http://localhost:5173');
  });

  it('should reject requests from unauthorized origins', async () => {
    app = createAppWithCORS('http://localhost:3000');

    const response = await request(app)
      .get('/test')
      .set('Origin', 'http://malicious-site.com');

    expect(response.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('should reject all origins when CORS_ORIGIN is not set', async () => {
    app = createAppWithCORS('');

    const response = await request(app)
      .get('/test')
      .set('Origin', 'http://localhost:3000');

    expect(response.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('should handle origins with whitespace correctly', async () => {
    app = createAppWithCORS('http://localhost:3000 , http://localhost:5173 ');

    const response = await request(app)
      .get('/test')
      .set('Origin', 'http://localhost:5173');

    expect(response.headers['access-control-allow-origin']).toBe('http://localhost:5173');
  });

  it('should enable credentials flag', async () => {
    app = createAppWithCORS('http://localhost:3000');

    const response = await request(app)
      .get('/test')
      .set('Origin', 'http://localhost:3000');

    expect(response.headers['access-control-allow-credentials']).toBe('true');
  });
});
