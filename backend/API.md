# Call Center CRM API Documentation

## Base URL

```
http://localhost:3000
```

## Authentication

All endpoints except `/auth/login` require a valid JWT token passed in the `Authorization` header:

```
Authorization: Bearer {token}
```

## Response Format

### Success Response (2xx)

```json
{
  "data": {},
  "message": "Success"
}
```

### Error Response (4xx, 5xx)

```json
{
  "statusCode": 400,
  "message": "Error message",
  "error": "BadRequest"
}
```

---

## Auth Endpoints

### Login

**Request:**
```
POST /auth/login
Content-Type: application/json

{
  "username": "operator1",
  "password": "operator123"
}
```

**Response (200):**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "username": "operator1",
    "full_name": "John Operator",
    "email": "john@callcenter.local",
    "role": "operator",
    "sip_extension": "1100",
    "is_active": true,
    "created_at": "2024-01-01T00:00:00Z"
  },
  "expires_in": 86400
}
```

### Validate Token

**Request:**
```
POST /auth/validate
Content-Type: application/json

{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Response (200):**
```json
{
  "valid": true,
  "payload": {
    "sub": "550e8400-e29b-41d4-a716-446655440000",
    "username": "operator1",
    "email": "john@callcenter.local",
    "role": "operator"
  }
}
```

---

## User Endpoints

### Get Current User Profile

**Request:**
```
GET /users/me
Authorization: Bearer {token}
```

**Response (200):**
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "username": "operator1",
  "full_name": "John Operator",
  "email": "john@callcenter.local",
  "role": "operator",
  "sip_extension": "1100",
  "is_active": true,
  "last_login": "2024-01-15T10:30:00Z",
  "created_at": "2024-01-01T00:00:00Z",
  "updated_at": "2024-01-15T10:30:00Z"
}
```

### Get All Users

**Request:**
```
GET /users?skip=0&take=50
Authorization: Bearer {token}
```

**Permissions:** Admin, Supervisor only

**Response (200):**
```json
{
  "data": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "username": "operator1",
      "full_name": "John Operator",
      "email": "john@callcenter.local",
      "role": "operator",
      "sip_extension": "1100",
      "is_active": true,
      "created_at": "2024-01-01T00:00:00Z"
    }
  ],
  "total": 10,
  "skip": 0,
  "take": 50
}
```

### Get Active Users

**Request:**
```
GET /users/active
Authorization: Bearer {token}
```

**Response (200):**
```json
[
  {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "username": "operator1",
    "full_name": "John Operator",
    "sip_extension": "1100",
    "is_active": true
  }
]
```

### Get User by ID

**Request:**
```
GET /users/:id
Authorization: Bearer {token}
```

**Permissions:** Admin, Supervisor only

**Response (200):**
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "username": "operator1",
  "full_name": "John Operator",
  "email": "john@callcenter.local",
  "role": "operator",
  "sip_extension": "1100",
  "is_active": true,
  "created_at": "2024-01-01T00:00:00Z"
}
```

### Update User

**Request:**
```
PATCH /users/:id
Authorization: Bearer {token}
Content-Type: application/json

{
  "full_name": "John Updated",
  "email": "john.updated@callcenter.local"
}
```

**Permissions:** Admin, Supervisor only

**Response (200):**
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "username": "operator1",
  "full_name": "John Updated",
  "email": "john.updated@callcenter.local",
  "role": "operator",
  "updated_at": "2024-01-15T11:00:00Z"
}
```

### Toggle User Active Status

**Request:**
```
PATCH /users/:id/toggle-active
Authorization: Bearer {token}
```

**Permissions:** Admin, Supervisor only

**Response (200):**
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "username": "operator1",
  "is_active": false
}
```

---

## Call Endpoints

### Originate Call (Click-to-Dial)

**Request:**
```
POST /calls/originate
Authorization: Bearer {token}
Content-Type: application/json

{
  "client_number": "+1234567890",
  "client_name": "John Client",
  "call_result": "Interested"
}
```

**Response (201):**
```json
{
  "id": "650e8400-e29b-41d4-a716-446655440001",
  "operator_id": "550e8400-e29b-41d4-a716-446655440000",
  "client_number": "+1234567890",
  "client_name": "John Client",
  "direction": "outbound",
  "status": "initiated",
  "started_at": null,
  "ended_at": null,
  "duration_seconds": null,
  "notes": null,
  "created_at": "2024-01-15T11:05:00Z"
}
```

### List Calls for Operator

**Request:**
```
GET /calls?skip=0&take=50&status=completed&from_date=2024-01-01&to_date=2024-01-31
Authorization: Bearer {token}
```

**Query Parameters:**
- `skip` (optional): Number of records to skip (default: 0)
- `take` (optional): Number of records to return (default: 50)
- `status` (optional): Filter by status (initiated, ringing, connected, disconnected, failed, completed)
- `direction` (optional): Filter by direction (inbound, outbound)
- `client_number` (optional): Search by client number
- `search` (optional): Search by client number or name
- `from_date` (optional): Start date filter (ISO 8601)
- `to_date` (optional): End date filter (ISO 8601)

**Response (200):**
```json
{
  "data": [
    {
      "id": "650e8400-e29b-41d4-a716-446655440001",
      "operator_id": "550e8400-e29b-41d4-a716-446655440000",
      "client_number": "+1234567890",
      "client_name": "John Client",
      "direction": "outbound",
      "status": "completed",
      "started_at": "2024-01-15T11:05:10Z",
      "ended_at": "2024-01-15T11:12:30Z",
      "duration_seconds": 440,
      "notes": "Customer interested in product",
      "created_at": "2024-01-15T11:05:00Z"
    }
  ],
  "total": 45,
  "skip": 0,
  "take": 50
}
```

### Get All Calls (Admin/Supervisor)

**Request:**
```
GET /calls/all
Authorization: Bearer {token}
```

**Permissions:** Admin, Supervisor only

**Response (200):**
```json
{
  "data": [...],
  "total": 150
}
```

### Get Call Details

**Request:**
```
GET /calls/:id
Authorization: Bearer {token}
```

**Response (200):**
```json
{
  "id": "650e8400-e29b-41d4-a716-446655440001",
  "operator_id": "550e8400-e29b-41d4-a716-446655440000",
  "operator": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "username": "operator1",
    "full_name": "John Operator"
  },
  "client_number": "+1234567890",
  "client_name": "John Client",
  "direction": "outbound",
  "status": "completed",
  "duration_seconds": 440,
  "started_at": "2024-01-15T11:05:10Z",
  "ended_at": "2024-01-15T11:12:30Z",
  "recording_filename": "out-1100-1234567890-20240115-110510.wav",
  "recording_path": "/var/spool/asterisk/monitor/out-1100-1234567890-20240115-110510.wav",
  "notes": "Customer interested in product",
  "events": [
    {
      "id": "750e8400-e29b-41d4-a716-446655440002",
      "event_type": "NEWCHANNEL",
      "details": "New channel: SIP/1100-00000001",
      "created_at": "2024-01-15T11:05:01Z"
    }
  ]
}
```

### Get Operator Statistics

**Request:**
```
GET /calls/stats
Authorization: Bearer {token}
```

**Response (200):**
```json
{
  "total_calls": 125,
  "completed_calls": 95,
  "failed_calls": 5,
  "total_duration_seconds": 45600,
  "average_duration_seconds": 480,
  "incoming_calls": 30,
  "outgoing_calls": 95
}
```

### Get All Statistics (Admin/Supervisor)

**Request:**
```
GET /calls/stats/all
Authorization: Bearer {token}
```

**Permissions:** Admin, Supervisor only

**Response (200):**
```json
{
  "total_calls": 5000,
  "total_completed_calls": 4200,
  "total_failed_calls": 150,
  "total_duration_seconds": 1800000,
  "average_call_duration": 430,
  "incoming_calls": 1500,
  "outgoing_calls": 3500
}
```

### Update Call Notes

**Request:**
```
PATCH /calls/:id/notes
Authorization: Bearer {token}
Content-Type: application/json

{
  "notes": "Customer interested in premium plan. Follow up next week."
}
```

**Response (200):**
```json
{
  "id": "650e8400-e29b-41d4-a716-446655440001",
  "notes": "Customer interested in premium plan. Follow up next week.",
  "updated_at": "2024-01-15T11:15:00Z"
}
```

### Recall Number

**Request:**
```
POST /calls/:id/recall
Authorization: Bearer {token}
```

**Response (201):**
```json
{
  "id": "650e8400-e29b-41d4-a716-446655440003",
  "operator_id": "550e8400-e29b-41d4-a716-446655440000",
  "client_number": "+1234567890",
  "is_recalled": true,
  "recalled_from_call_id": "650e8400-e29b-41d4-a716-446655440001",
  "recall_count": 2,
  "status": "initiated",
  "created_at": "2024-01-15T11:20:00Z"
}
```

---

## Recording Endpoints

### Stream Recording

**Request:**
```
GET /recordings/:callId/stream
Authorization: Bearer {token}
Range: bytes=0-10239
```

**Response (200 or 206):**
- Content-Type: audio/wav
- Content-Length: {size}
- Content-Range: bytes 0-10239/520000 (if range requested)
- Accept-Ranges: bytes

**Note:** Supports HTTP Range requests for seeking within audio file.

### Get Recording Metadata

**Request:**
```
GET /recordings/:callId/metadata
Authorization: Bearer {token}
```

**Response (200):**
```json
{
  "filename": "out-1100-1234567890-20240115-110510.wav",
  "size": 520000,
  "created_at": "2024-01-15T11:05:10Z",
  "duration": 440
}
```

### Delete Recording

**Request:**
```
DELETE /recordings/:callId
Authorization: Bearer {token}
```

**Response (204):** No Content

---

## Health Endpoints

### Health Check

**Request:**
```
GET /health
```

**Response (200):**
```json
{
  "status": "healthy",
  "timestamp": "2024-01-15T11:30:00Z",
  "services": {
    "database": "healthy",
    "asterisk": "healthy"
  }
}
```

### Readiness Check

**Request:**
```
GET /health/ready
```

**Response (200):**
```json
{
  "ready": true,
  "timestamp": "2024-01-15T11:30:00Z"
}
```

---

## WebSocket Events

### Connect

```javascript
const socket = io('http://localhost:3000');

socket.on('connect', () => {
  socket.emit('authenticate', {
    userId: '550e8400-e29b-41d4-a716-446655440000',
    token: 'JWT_TOKEN'
  });
});
```

### Get Asterisk Status

```javascript
socket.emit('get_asterisk_status');
socket.on('asterisk_status', (data) => {
  console.log('Asterisk Status:', data);
  // { connected: true, version: "Asterisk 18.0.0", activeChannels: 5 }
});
```

### Join Call Room

```javascript
socket.emit('join_call_room', {
  callId: '650e8400-e29b-41d4-a716-446655440001'
});

socket.on('joined_call_room', (data) => {
  console.log('Joined call room:', data);
});
```

### Listen for Call Status Updates

```javascript
socket.on('call_status_update', (data) => {
  console.log('Call Status Update:', data);
  // {
  //   callId: '650e8400-e29b-41d4-a716-446655440001',
  //   status: 'connected',
  //   timestamp: '2024-01-15T11:05:10Z'
  // }
});
```

### Listen for Call Events

```javascript
socket.on('call_event', (data) => {
  console.log('Call Event:', data);
  // {
  //   callId: '650e8400-e29b-41d4-a716-446655440001',
  //   eventType: 'DIAL',
  //   data: { dialstring: 'SIP/1234567890', dialStatus: 'RINGING' },
  //   timestamp: '2024-01-15T11:05:05Z'
  // }
});
```

### Listen for Recording Started

```javascript
socket.on('recording_started', (data) => {
  console.log('Recording Started:', data);
  // {
  //   callId: '650e8400-e29b-41d4-a716-446655440001',
  //   filename: 'out-1100-1234567890-20240115-110510.wav',
  //   recordingPath: '/var/spool/asterisk/monitor/...',
  //   timestamp: '2024-01-15T11:05:10Z'
  // }
});
```

### Ping/Pong

```javascript
socket.emit('ping');
socket.on('pong', () => {
  console.log('Pong received');
});
```

---

## Error Codes

| Code | Message | Description |
|------|---------|-------------|
| 400 | Bad Request | Invalid request parameters |
| 401 | Unauthorized | Missing or invalid JWT token |
| 403 | Forbidden | Insufficient permissions |
| 404 | Not Found | Resource not found |
| 409 | Conflict | Resource already exists (duplicate) |
| 500 | Internal Server Error | Server error |

---

## Rate Limiting

Recommended rate limiting (to be implemented):
- 100 requests per minute per IP
- 50 WebSocket connections per user
- 10 originate calls per minute per operator

---

## Pagination

List endpoints support pagination with `skip` and `take` parameters:

```
GET /calls?skip=0&take=50
```

- `skip`: Number of records to skip (default: 0)
- `take`: Number of records to return (default: 50, max: 500)

---

## Filtering & Searching

Supported filters vary by endpoint:

**Call Filters:**
- `status`: Call status
- `direction`: Call direction (inbound/outbound)
- `client_number`: Exact or partial phone number
- `search`: Search across client_number and client_name
- `from_date`: Start date (ISO 8601)
- `to_date`: End date (ISO 8601)

**Example:**
```
GET /calls?status=completed&direction=outbound&from_date=2024-01-01T00:00:00Z&to_date=2024-01-31T23:59:59Z
```

---

## Request/Response Validation

All request bodies are validated using class-validator. Common validation errors:

```json
{
  "statusCode": 400,
  "message": [
    "client_number must be a valid phone number"
  ],
  "error": "Bad Request"
}
```

---

## CORS Policy

CORS is enabled for the origin specified in `CORS_ORIGIN` environment variable (default: http://localhost:3001).

---

## API Versioning

Currently on v1. Future versions will use versioning prefix: `/api/v2/...`
