# RouteLedger API — Curl Examples

## Health Check

```bash
curl -s http://localhost:3000/api/v1/health | jq
```

## Delivery Events — Full Lifecycle

### 1. Create delivery (CREADA)

```bash
curl -s -X POST http://localhost:3000/api/v1/delivery-events \
  -H "Content-Type: application/json" \
  -d '{
    "eventId": "evt-001",
    "trackingNumber": "TRK-2024-0001",
    "status": "CREADA",
    "merchantId": "550e8400-e29b-41d4-a716-446655440000",
    "eventOccurredAt": "2024-01-15T10:00:00.000Z"
  }' | jq
```

### 2. Assign courier (ASIGNADA)

```bash
curl -s -X POST http://localhost:3000/api/v1/delivery-events \
  -H "Content-Type: application/json" \
  -d '{
    "eventId": "evt-002",
    "trackingNumber": "TRK-2024-0001",
    "status": "ASIGNADA",
    "merchantId": "550e8400-e29b-41d4-a716-446655440000",
    "courierId": "550e8400-e29b-41d4-a716-446655440001",
    "eventOccurredAt": "2024-01-15T10:30:00.000Z"
  }' | jq
```

### 3. Pickup (RECOGIDA)

```bash
curl -s -X POST http://localhost:3000/api/v1/delivery-events \
  -H "Content-Type: application/json" \
  -d '{
    "eventId": "evt-003",
    "trackingNumber": "TRK-2024-0001",
    "status": "RECOGIDA",
    "merchantId": "550e8400-e29b-41d4-a716-446655440000",
    "courierId": "550e8400-e29b-41d4-a716-446655440001",
    "eventOccurredAt": "2024-01-15T11:00:00.000Z"
  }' | jq
```

### 4. In transit (EN_RUTA)

```bash
curl -s -X POST http://localhost:3000/api/v1/delivery-events \
  -H "Content-Type: application/json" \
  -d '{
    "eventId": "evt-004",
    "trackingNumber": "TRK-2024-0001",
    "status": "EN_RUTA",
    "merchantId": "550e8400-e29b-41d4-a716-446655440000",
    "courierId": "550e8400-e29b-41d4-a716-446655440001",
    "eventOccurredAt": "2024-01-15T11:30:00.000Z"
  }' | jq
```

### 5. Delivered (ENTREGADA)

```bash
curl -s -X POST http://localhost:3000/api/v1/delivery-events \
  -H "Content-Type: application/json" \
  -d '{
    "eventId": "evt-005",
    "trackingNumber": "TRK-2024-0001",
    "status": "ENTREGADA",
    "merchantId": "550e8400-e29b-41d4-a716-446655440000",
    "courierId": "550e8400-e29b-41d4-a716-446655440001",
    "eventOccurredAt": "2024-01-15T12:00:00.000Z"
  }' | jq
```

## Error Cases

### Duplicate event (409 Conflict)

```bash
curl -s -X POST http://localhost:3000/api/v1/delivery-events \
  -H "Content-Type: application/json" \
  -d '{
    "eventId": "evt-001",
    "trackingNumber": "TRK-2024-0001",
    "status": "CREADA",
    "merchantId": "550e8400-e29b-41d4-a716-446655440000",
    "eventOccurredAt": "2024-01-15T10:00:00.000Z"
  }' | jq
```

### Invalid transition (422 Unprocessable Entity)

```bash
curl -s -X POST http://localhost:3000/api/v1/delivery-events \
  -H "Content-Type: application/json" \
  -d '{
    "eventId": "evt-bad-001",
    "trackingNumber": "TRK-2024-0002",
    "status": "CREADA",
    "merchantId": "550e8400-e29b-41d4-a716-446655440000",
    "eventOccurredAt": "2024-01-15T10:00:00.000Z"
  }' | jq

# Then try to skip to EN_RUTA
curl -s -X POST http://localhost:3000/api/v1/delivery-events \
  -H "Content-Type: application/json" \
  -d '{
    "eventId": "evt-bad-002",
    "trackingNumber": "TRK-2024-0002",
    "status": "EN_RUTA",
    "merchantId": "550e8400-e29b-41d4-a716-446655440000",
    "eventOccurredAt": "2024-01-15T10:30:00.000Z"
  }' | jq
```

### Event after terminal state (422 Unprocessable Entity)

```bash
# After ENTREGADA on TRK-2024-0001, try adding more events
curl -s -X POST http://localhost:3000/api/v1/delivery-events \
  -H "Content-Type: application/json" \
  -d '{
    "eventId": "evt-after-terminal",
    "trackingNumber": "TRK-2024-0001",
    "status": "FALLIDA",
    "merchantId": "550e8400-e29b-41d4-a716-446655440000",
    "eventOccurredAt": "2024-01-15T13:00:00.000Z"
  }' | jq
```

### Merchant not found (404)

```bash
curl -s -X POST http://localhost:3000/api/v1/delivery-events \
  -H "Content-Type: application/json" \
  -d '{
    "eventId": "evt-no-merchant",
    "trackingNumber": "TRK-2024-0099",
    "status": "CREADA",
    "merchantId": "00000000-0000-0000-0000-000000000000",
    "eventOccurredAt": "2024-01-15T10:00:00.000Z"
  }' | jq
```

### Validation error (400)

```bash
curl -s -X POST http://localhost:3000/api/v1/delivery-events \
  -H "Content-Type: application/json" \
  -d '{
    "eventId": "",
    "trackingNumber": "",
    "status": "INVALID",
    "merchantId": "not-a-uuid",
    "eventOccurredAt": "not-a-date"
  }' | jq
```

## Out-of-Order Event Processing

```bash
# Send ASIGNADA first (but it occurred later in reality)
curl -s -X POST http://localhost:3000/api/v1/delivery-events \
  -H "Content-Type: application/json" \
  -d '{
    "eventId": "evt-ooo-002",
    "trackingNumber": "TRK-2024-0003",
    "status": "CREADA",
    "merchantId": "550e8400-e29b-41d4-a716-446655440000",
    "eventOccurredAt": "2024-01-15T10:00:00.000Z"
  }' | jq

# Now send the ASIGNADA event that happened after
curl -s -X POST http://localhost:3000/api/v1/delivery-events \
  -H "Content-Type: application/json" \
  -d '{
    "eventId": "evt-ooo-003",
    "trackingNumber": "TRK-2024-0003",
    "status": "ASIGNADA",
    "merchantId": "550e8400-e29b-41d4-a716-446655440000",
    "courierId": "550e8400-e29b-41d4-a716-446655440001",
    "eventOccurredAt": "2024-01-15T11:00:00.000Z"
  }' | jq
```

### FALLIDA from any non-terminal state

```bash
curl -s -X POST http://localhost:3000/api/v1/delivery-events \
  -H "Content-Type: application/json" \
  -d '{
    "eventId": "evt-fail-001",
    "trackingNumber": "TRK-2024-0004",
    "status": "CREADA",
    "merchantId": "550e8400-e29b-41d4-a716-446655440000",
    "eventOccurredAt": "2024-01-15T10:00:00.000Z"
  }' | jq

curl -s -X POST http://localhost:3000/api/v1/delivery-events \
  -H "Content-Type: application/json" \
  -d '{
    "eventId": "evt-fail-002",
    "trackingNumber": "TRK-2024-0004",
    "status": "FALLIDA",
    "merchantId": "550e8400-e29b-41d4-a716-446655440000",
    "eventOccurredAt": "2024-01-15T10:30:00.000Z",
    "metadata": { "reason": "Cliente no disponible" }
  }' | jq
```
