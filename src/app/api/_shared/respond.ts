import { NextResponse } from 'next/server';
import { logger } from '@/core/shared/logger';
import { err, type Result, type ErrorCode } from '@/core/shared/envelope';

const STATUS: Record<ErrorCode, number> = {
  VALIDATION_ERROR: 400,
  UNAUTHORIZED: 401,
  NOT_FOUND: 404,
  CONFLICT: 409,
  INTERNAL: 500,
};

// Serialize a Result verbatim; the handler only chooses the HTTP status.
export function respond<T>(result: Result<T>, okStatus = 200) {
  const status = result.ok ? okStatus : STATUS[result.error.code];
  return NextResponse.json(result, { status });
}

// Wrap every handler: an unexpected throw becomes a redacted log + generic INTERNAL envelope
// (never leak a stack trace or DB detail to the client).
export async function handle<T>(fn: () => Promise<Result<T>>, okStatus = 200) {
  try {
    return respond(await fn(), okStatus);
  } catch (e) {
    // Log only a scrubbed shape — never the raw error, whose message/meta can embed Prisma field
    // values (e.g. the offending email) and leak into server logs (LOW-4). Client sees generic 500.
    const scrubbed = e as { name?: string; code?: string };
    logger.error({ err: { name: scrubbed?.name, code: scrubbed?.code } }, 'unhandled route error');
    return respond(err('INTERNAL', 'Internal error'), 500);
  }
}
