import { describe, it, expect } from 'vitest';
import pino from 'pino';

// The exported `logger` writes to fd 1 via sonic-boom, which bypasses spy-able JS streams. To assert
// the redaction CONTRACT faithfully we build a pino logger with the SAME redact config piped to an
// in-memory sink. These paths MUST stay in sync with src/core/shared/logger.ts (guideline §5).
const REDACT_PATHS = [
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
];

function capture(): { logger: pino.Logger; lines: () => Record<string, unknown>[] } {
  const chunks: string[] = [];
  const sink = { write: (s: string) => chunks.push(s) };
  const logger = pino(
    { level: 'info', redact: { paths: REDACT_PATHS, censor: '[REDACTED]' } },
    sink as unknown as import('node:stream').Writable,
  );
  return { logger, lines: () => chunks.map((c) => JSON.parse(c)) };
}

describe('logger redaction (guideline §5)', () => {
  it('redacts top-level secret keys', () => {
    const { logger, lines } = capture();
    logger.info(
      { password: 'hunter2', token: 'jwt.abc', DATABASE_URL: 'postgres://u:p@h/db' },
      'x',
    );
    const rec = lines()[0];
    expect(rec.password).toBe('[REDACTED]');
    expect(rec.token).toBe('[REDACTED]');
    expect(rec.DATABASE_URL).toBe('[REDACTED]');
  });

  it('redacts nested passwordHash and request auth/cookie headers', () => {
    const { logger, lines } = capture();
    logger.info(
      {
        user: { passwordHash: 'argon2id$leak', password: 'p' },
        req: { headers: { authorization: 'Bearer secret', cookie: 'sid=1' } },
      },
      'x',
    );
    const rec = lines()[0] as Record<string, Record<string, unknown>>;
    expect(rec.user.passwordHash).toBe('[REDACTED]');
    expect(rec.user.password).toBe('[REDACTED]');
    expect((rec.req.headers as Record<string, unknown>).authorization).toBe('[REDACTED]');
    expect((rec.req.headers as Record<string, unknown>).cookie).toBe('[REDACTED]');
  });

  it('leaves non-secret fields intact', () => {
    const { logger, lines } = capture();
    logger.info({ email: 'a@b.io', taskId: '123' }, 'x');
    const rec = lines()[0];
    expect(rec.email).toBe('a@b.io');
    expect(rec.taskId).toBe('123');
  });
});
