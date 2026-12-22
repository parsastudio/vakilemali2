type LogLevel = 'info' | 'warn' | 'error';

interface SerializedError {
  name: string;
  message: string;
  code?: string;
  statusCode?: number;
  stack?: string;
}

const MAX_STACK_LENGTH = 1200;

export function serializeServerError(err: unknown): SerializedError {
  if (err instanceof Error) {
    const record = err as Error & { code?: unknown; statusCode?: unknown; cause?: unknown };
    const causeCode =
      record.cause && typeof record.cause === 'object' && 'code' in record.cause
        ? (record.cause as { code?: unknown }).code
        : undefined;
    const rawCode = record.code ?? causeCode;
    return {
      name: err.name || 'Error',
      message: err.message || 'Unknown error',
      ...(typeof rawCode === 'string' || typeof rawCode === 'number'
        ? { code: String(rawCode) }
        : {}),
      ...(typeof record.statusCode === 'number' ? { statusCode: record.statusCode } : {}),
      ...(err.stack ? { stack: err.stack.slice(0, MAX_STACK_LENGTH) } : {}),
    };
  }

  if (err && typeof err === 'object') {
    const obj = err as { message?: unknown; statusCode?: unknown; code?: unknown };
    return {
      name: 'NonErrorObject',
      message: typeof obj.message === 'string' ? obj.message : String(err),
      ...(typeof obj.code === 'string' || typeof obj.code === 'number'
        ? { code: String(obj.code) }
        : {}),
      ...(typeof obj.statusCode === 'number' ? { statusCode: obj.statusCode } : {}),
    };
  }

  return {
    name: 'UnknownError',
    message: String(err),
  };
}

function emitLog(
  level: LogLevel,
  event: string,
  message: string,
  context?: Record<string, unknown>,
  error?: unknown,
): void {
  const payload = {
    timestamp: new Date().toISOString(),
    level,
    event,
    message,
    ...(context && Object.keys(context).length > 0 ? { context } : {}),
    ...(error !== undefined ? { error: serializeServerError(error) } : {}),
  };
  const line = JSON.stringify(payload);
  if (level === 'error') {
    console.error(line);
  } else if (level === 'warn') {
    console.warn(line);
  } else {
    console.info(line);
  }
}

export function logServerInfo(
  event: string,
  message: string,
  context?: Record<string, unknown>,
): void {
  emitLog('info', event, message, context);
}

export function logServerWarn(
  event: string,
  message: string,
  context?: Record<string, unknown>,
  error?: unknown,
): void {
  emitLog('warn', event, message, context, error);
}

export function logServerError(
  event: string,
  error: unknown,
  context?: Record<string, unknown>,
  message?: string,
): void {
  const serialized = serializeServerError(error);
  emitLog('error', event, message || serialized.message, context, error);
}
