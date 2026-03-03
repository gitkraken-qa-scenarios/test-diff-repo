export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface TraceContext {
  traceId: string;
  spanId: string;
  parentSpanId?: string;
  serviceName: string;
  environment: string;
}

export interface TraceEntry {
  level: LogLevel;
  message: string;
  timestamp: Date;
  context: TraceContext;
  durationMs?: number;
  attributes?: Record<string, string | number | boolean>;
}

/**
 * Formats a trace entry as a single-line JSON string suitable for
 * structured log ingestion (e.g., Datadog, Loki, CloudWatch).
 */
export function formatTraceAsJson(entry: TraceEntry): string {
  const payload = {
    timestamp: entry.timestamp.toISOString(),
    level: entry.level.toUpperCase(),
    message: entry.message,
    trace_id: entry.context.traceId,
    span_id: entry.context.spanId,
    parent_span_id: entry.context.parentSpanId ?? null,
    service: entry.context.serviceName,
    env: entry.context.environment,
    duration_ms: entry.durationMs ?? null,
    ...flattenAttributes(entry.attributes),
  };

  return JSON.stringify(payload);
}

/**
 * Formats a trace entry as a human-readable string for local development
 * console output.
 *
 * Example output:
 *   [2024-05-01T12:00:00.000Z] INFO  [svc=auth-handler] Authenticated user in 42ms
 *   trace_id=abc123 span_id=def456
 */
export function formatTraceAsText(entry: TraceEntry): string {
  const ts = entry.timestamp.toISOString();
  const level = entry.level.toUpperCase().padEnd(5);
  const svc = entry.context.serviceName;
  const duration = entry.durationMs !== undefined ? ` in ${entry.durationMs}ms` : '';

  const firstLine = `[${ts}] ${level} [svc=${svc}] ${entry.message}${duration}`;
  const traceLine = `  trace_id=${entry.context.traceId} span_id=${entry.context.spanId}`;

  const attrLines = entry.attributes
    ? Object.entries(entry.attributes)
        .map(([k, v]) => `  ${k}=${v}`)
        .join('\n')
    : '';

  return [firstLine, traceLine, attrLines].filter(Boolean).join('\n');
}

/**
 * Builds a child TraceContext by inheriting service/env and promoting the
 * current spanId to parentSpanId, generating a new spanId.
 */
export function deriveChildContext(
  parent: TraceContext,
  newSpanId: string
): TraceContext {
  return {
    traceId: parent.traceId,
    spanId: newSpanId,
    parentSpanId: parent.spanId,
    serviceName: parent.serviceName,
    environment: parent.environment,
  };
}

function flattenAttributes(
  attrs?: Record<string, string | number | boolean>
): Record<string, string | number | boolean> {
  if (!attrs) return {};
  const result: Record<string, string | number | boolean> = {};
  for (const [k, v] of Object.entries(attrs)) {
    result[`attr_${k}`] = v;
  }
  return result;
}
