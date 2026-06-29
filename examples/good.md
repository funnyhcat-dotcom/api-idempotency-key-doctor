# Idempotency keys

Use the `Idempotency-Key` header for safe retries of write requests. Supported operations include `POST /v1/payments`, `POST /v1/orders`, `PUT /v1/customers/{id}`, `PATCH /v1/subscriptions/{id}`, and selected DELETE mutation endpoints. Some payment endpoints require an idempotency key.

Generate keys client-side with a UUID, ULID, or other random high-entropy unique value. Handle collisions by generating a new key for a new logical operation.

```bash
curl -X POST https://api.example.com/v1/payments \
  -H "Idempotency-Key: 01J2YQ8G6XQ0RANDOMULID" \
  -H "Content-Type: application/json" \
  -d '{"amount":1200,"currency":"usd","order_id":"ord_123"}'
```

Replay window: idempotency keys, request fingerprints, status code, response body, and cached response metadata are stored for 24 hours. After the TTL expires, the same key may be treated as new.

Same key and same request: if a network timeout or connection reset occurs, retry with the same `Idempotency-Key`. The server returns the original first response, including status code and response body.

```bash
curl -X POST https://api.example.com/v1/payments \
  -H "Idempotency-Key: 01J2YQ8G6XQ0RANDOMULID" \
  -d '{"amount":1200,"currency":"usd","order_id":"ord_123"}'
```

Same key with a different payload returns 409 conflict:

```json
{
  "error": {
    "code": "idempotency_key_reused",
    "message": "This Idempotency-Key was already used with a different request body",
    "status": 409,
    "request_id": "req_123"
  }
}
```

Concurrent duplicate requests with the same key are serialized. If another identical request is in-flight, the second request waits for the first response or returns `409 idempotency_key_in_flight`.

Retry guidance: reuse the same key for transient network timeout, 500, 503, and connection reset scenarios. Use exponential backoff. Do not reuse the same key for a new order, new charge, or changed payload.

Error codes include `invalid_idempotency_key`, `idempotency_key_reused`, `idempotency_key_in_flight`, and `idempotency_key_expired`.

Security and privacy: do not include secrets, PII, personal data, tokens, emails, or card numbers in idempotency keys.

Observability: log the idempotency key hash, `request_id`, and `trace_id` for debugging and support, but avoid logging raw sensitive values.

Troubleshooting: duplicate charges usually mean the client generated a new key for a retry. Mismatch conflicts mean the same key was reused with a different body. Expired keys require starting a new operation.
