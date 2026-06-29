const CHECKS = [
  { id: 'header-name', points: 10, message: 'Documents idempotency key header/name.', test: t => /(Idempotency-Key|idempotency key|idempotency-key|idempotency_key)/i.test(t) },
  { id: 'method-scope', points: 8, message: 'Explains which methods/endpoints support it.', test: t => /(POST|PUT|PATCH|DELETE|write request|mutation|endpoint|operation)/i.test(t) && /(support|accepted|required|optional)/i.test(t) },
  { id: 'key-generation', points: 8, message: 'Gives key generation guidance.', test: t => /(UUID|ULID|random|unique|generate|collision|entropy|client generated)/i.test(t) },
  { id: 'replay-window', points: 9, message: 'States retention/replay window.', test: t => /(replay window|retention|kept for|stored for|expires|TTL|24 hours|day|hour)/i.test(t) },
  { id: 'same-request', points: 9, message: 'Explains same-key same-request behavior.', test: t => /(same key|same request|identical request|same payload|replay|cached response|returns same response)/i.test(t) },
  { id: 'mismatch-conflict', points: 10, message: 'Explains mismatched payload conflict.', test: t => /(mismatch|different payload|different body|conflict|409|idempotency_key_reused|parameter mismatch)/i.test(t) },
  { id: 'concurrency-race', points: 8, message: 'Covers concurrent duplicate requests.', test: t => /(concurrent|parallel|race|in-flight|in flight|simultaneous|duplicate request)/i.test(t) },
  { id: 'retry-guidance', points: 8, message: 'Gives retry guidance.', test: t => /(retry|network timeout|timeout|connection reset|safe to retry|backoff|transient)/i.test(t) },
  { id: 'response-caching', points: 7, message: 'Explains response/status caching.', test: t => /(cached response|cache|status code|response body|first response|result is stored|replay response)/i.test(t) },
  { id: 'error-codes', points: 7, message: 'Documents related error codes.', test: t => /(409|400|422|idempotency|error code|invalid_idempotency_key|key_reused|conflict)/i.test(t) },
  { id: 'examples', points: 10, message: 'Includes concrete examples.', test: t => /(curl|```bash|```json|HTTP\/|POST\s+\/)/i.test(t) && /(Idempotency-Key|idempotency)/i.test(t) },
  { id: 'security-privacy', points: 3, message: 'Mentions security/privacy for keys.', test: t => /(secret|PII|sensitive|do not include|personal data|token|privacy)/i.test(t) },
  { id: 'observability', points: 3, message: 'Mentions logging/traceability.', test: t => /(log|request_id|trace_id|debug|support|observability|dashboard)/i.test(t) },
  { id: 'troubleshooting', points: 2, message: 'Has troubleshooting guidance.', test: t => /(troubleshooting|debug|common errors|diagnose|support)/i.test(t) }
];

export function parseArgs(argv) {
  const options = { file: '', minScore: 80, json: false, help: false, expectFail: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') options.help = true;
    else if (arg === '--json') options.json = true;
    else if (arg === '--expect-fail') options.expectFail = true;
    else if (arg === '--min-score') {
      const n = Number(argv[++i]);
      if (!Number.isFinite(n) || n < 0 || n > 100) throw new Error('--min-score must be 0-100');
      options.minScore = n;
    } else if (arg.startsWith('--')) throw new Error(`Unknown option: ${arg}`);
    else if (!options.file) options.file = arg;
    else throw new Error(`Unexpected argument: ${arg}`);
  }
  return options;
}

export function auditIdempotencyDocs(documentText, options = {}) {
  const text = String(documentText || '');
  const checks = CHECKS.map(c => ({ id: c.id, points: c.points, passed: c.test(text), message: c.message }));
  const earned = checks.filter(c => c.passed).reduce((s, c) => s + c.points, 0);
  const possible = checks.reduce((s, c) => s + c.points, 0);
  const score = Math.round((earned / possible) * 100);
  const minScore = options.minScore ?? 80;
  const warnings = buildWarnings(text);
  return { score, minScore, passed: score >= minScore, earned, possible, checks, warnings, recommendations: checks.filter(c => !c.passed).map(c => recommendationFor(c.id)) };
}
export const auditErrorCatalogDocs = auditIdempotencyDocs;

function buildWarnings(text) {
  const warnings = [];
  if (/(Idempotency-Key|idempotency key)/i.test(text) && !/(UUID|ULID|random|unique|entropy)/i.test(text)) warnings.push('Idempotency docs should explain safe unique key generation.');
  if (/(retry|timeout|network)/i.test(text) && !/(same key|reuse the key|same Idempotency-Key)/i.test(text)) warnings.push('Retry docs should explicitly say to reuse the same idempotency key.');
  if (/(same key|reuse)/i.test(text) && !/(different payload|mismatch|409|conflict)/i.test(text)) warnings.push('Idempotency docs should define behavior when the same key is reused with a different payload.');
  if (/(expires|TTL|retention|stored)/i.test(text) && !/(hour|day|24|48|72|duration)/i.test(text)) warnings.push('Replay-window docs should include an exact duration.');
  return warnings;
}

function recommendationFor(id) {
  return {
    'header-name': 'Document the exact header or field name, usually Idempotency-Key.',
    'method-scope': 'List which write methods/endpoints support or require idempotency keys.',
    'key-generation': 'Recommend UUID/ULID/random high-entropy client-generated unique keys and collision handling.',
    'replay-window': 'State how long keys and responses are retained for replay/duplicate detection.',
    'same-request': 'Explain that reusing the same key with the same request returns the original/cached response.',
    'mismatch-conflict': 'Define 409/conflict behavior when the same key is reused with a different payload.',
    'concurrency-race': 'Explain simultaneous duplicate requests and in-flight/race behavior.',
    'retry-guidance': 'Tell clients to reuse the same key after network timeouts and retry with backoff.',
    'response-caching': 'Document whether status code, response body, and errors are cached/replayed.',
    'error-codes': 'Document invalid key, reused key, parameter mismatch, 409 conflict, and related errors.',
    examples: 'Add curl/JSON examples for first request, retry, conflict, and timeout scenarios.',
    'security-privacy': 'Warn not to put secrets, PII, tokens, or sensitive data in idempotency keys.',
    observability: 'Mention logging keys safely with request_id/trace_id for debugging and support.',
    troubleshooting: 'Add troubleshooting for duplicate charges, key collisions, mismatches, and expired keys.'
  }[id] || `Improve ${id}.`;
}

export function formatReport(report) {
  const lines = [`${report.passed ? '✅' : '❌'} api-idempotency-key-doctor score: ${report.score}/100 (minimum ${report.minScore})`, ''];
  for (const c of report.checks) lines.push(`${c.passed ? '✅' : '❌'} ${c.id} (+${c.points}) — ${c.message}`);
  if (report.warnings.length) lines.push('', 'Warnings:', ...report.warnings.map(w => `- ${w}`));
  if (report.recommendations.length) lines.push('', 'Recommendations:', ...report.recommendations.map(r => `- ${r}`));
  return lines.join('\n');
}
