# api-idempotency-key-doctor

A zero-dependency CLI that grades API idempotency-key documentation so developers can safely retry payments, orders, imports, and other write operations without duplicate side effects.

```bash
npx api-idempotency-key-doctor docs/idempotency.md --min-score 85
```

## Checks

- Exact header/field name, usually `Idempotency-Key`
- Supported methods and endpoints
- UUID/ULID/random high-entropy key generation
- Replay/retention/TTL window
- Same key + same request behavior
- Same key + different payload conflict behavior
- Concurrent duplicate/in-flight request behavior
- Retry guidance after timeouts/transient failures
- Cached response/status behavior
- Related error codes
- Concrete curl/JSON examples
- Security/privacy warnings for key contents
- Logging/request_id/trace_id observability
- Troubleshooting guidance

## Usage

```bash
api-idempotency-key-doctor README.md
api-idempotency-key-doctor docs/idempotency.md --min-score 90
api-idempotency-key-doctor docs/idempotency.md --json
```

Exit code is non-zero when the score is below the minimum, so it works in CI.

## CI

```yaml
- run: npx api-idempotency-key-doctor docs/idempotency.md --min-score 85
```

## Local development

```bash
npm install
npm run check
```

## License

MIT
