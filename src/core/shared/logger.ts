import pino from 'pino';

// Redaction covers auth/cookie/password/token/DATABASE_URL (guideline §5). Never log full
// request/response bodies by default. pino is framework-agnostic → allowed in core.
export const logger = pino({
  level: process.env.LOG_LEVEL ?? 'info',
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      'res.headers["set-cookie"]',
      'password',
      'passwordHash',
      'token',
      'DATABASE_URL',
      '*.password',
      '*.passwordHash',
      '*.token',
      '*.DATABASE_URL',
    ],
    censor: '[REDACTED]',
  },
});
