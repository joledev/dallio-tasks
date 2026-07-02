import type { ErrorCode } from '@/core/shared/envelope';

// The single source that maps the envelope's closed `error.code` set (§3) to user-facing copy.
// Because `ErrorCode` is a closed union, `Record<ErrorCode, string>` is exhaustive — adding a new
// code without a message here is a compile error.
export const ERROR_MESSAGE: Record<ErrorCode, string> = {
  VALIDATION_ERROR: 'Please check the highlighted fields.',
  UNAUTHORIZED: 'Your session is not active. Reload the page.',
  NOT_FOUND: 'That task no longer exists — the list has been refreshed.',
  CONFLICT: 'That value conflicts with an existing record.',
  INTERNAL: 'Something went wrong. Please try again.',
};

export type { ErrorCode };
