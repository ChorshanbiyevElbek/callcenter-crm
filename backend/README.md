# Call Center CRM Backend

A production-ready NestJS backend for a Call Center Customer Relationship Management system with Asterisk PBX integration, real-time WebSocket updates, and comprehensive call recording management.

## Features

- JWT-based authentication and authorization
- Role-based access control (Admin, Supervisor, Operator)
- Asterisk AMI integration for click-to-dial functionality
- Real-time call status updates via WebSocket
- Call recording management and streaming
- Comprehensive call history and operator statistics
- PostgreSQL database with TypeORM ORM
- Passport.js authentication strategies
- Bcrypt password hashing

## Tech Stack

- **Framework**: NestJS 10
- **Database**: PostgreSQL 16
- **ORM**: TypeORM
- **Authentication**: JWT, Passport.js
- **Real-time**: Socket.IO
- **PBX Integration**: Asterisk Manager Interface (AMI)
- **Language**: TypeScript 5

## Prerequisites

- Node.js 20+ (or Docker)
- PostgreSQL 16+ (or use Docker Compose)
- Asterisk PBX with AMI enabled
- npm or yarn

## Installation

### Local Development

1. Clone the repository and navigate to the backend directory:

```bash
cd backend
```

2. Install dependencies:

```bash
npm install
```

3. Create a `.env` file from the example:

```bash
cp .env.example .env
```

4. Configure environment variables in `.env`:

```env
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=postgres
DB_NAME=call_center_crm
ASTERISK_HOST=localhost
ASTERISK_PORT=5038
ASTERISK_USERNAME=admin
ASTERISK_PASSWORD=admin
JWT_SECRET=CHANGE_ME_JWT_SECRET_MIN_32_CHARS_RANDOM
```

5. Ensure PostgreSQL is running, then start the application:

```bash
npm run start:dev
```

The API will be available at `http://localhost:3000`

### Docker Setup

1. Ensure Docker and Docker Compose are installed

2. Start all services:

```bash
docker-compose up
```

This will:
- Start PostgreSQL on port 5432
- Start Asterisk on port 5038
- Start the NestJS backend on port 3000

Databases and tables are created automatically via TypeORM synchronization.

## Project Structure

```
src/
├── auth/                 # Authentication module
│   ├── strategies/       # JWT and Local Passport strategies
│   ├── guards/          # JWT and Role-based access guards
│   ├── decorators/      # Custom decorators
│   ├── dto/             # Data transfer objects
│   ├── auth.service.ts
│   ├── auth.controller.ts
│   └── auth.module.ts
├── users/               # User management module
│   ├── user.entity.ts
│   ├── users.service.ts
│   ├── users.controller.ts
│   └── users.module.ts
├── calls/               # Call management module
│   ├── call.entity.ts
│   ├── call-event.entity.ts
│   ├── calls.service.ts
│   ├── calls.controller.ts
│   ├── dto/
│   └── calls.module.ts
├── recordings/          # Recording management module
│   ├── recordings.service.ts
│   ├── recordings.controller.ts
│   └── recordings.module.ts
├── asterisk/            # Asterisk integration module
│   ├── asterisk.service.ts
│   ├── asterisk.gateway.ts
│   └── asterisk.module.ts
├── config/              # Configuration files
│   └── database.config.ts
├── app.module.ts        # Root module
└── main.ts              # Application entry point
```

## API Endpoints

### Authentication

- `POST /auth/login` - User login
- `POST /auth/validate` - Validate JWT token

### Users

- `GET /users/me` - Get current user profile
- `GET /users` - List all users (Admin/Supervisor only)
- `GET /users/:id` - Get user by ID (Admin/Supervisor only)
- `PATCH /users/:id` - Update user (Admin/Supervisor only)
- `PATCH /users/:id/toggle-active` - Toggle user active status

### Calls

- `POST /calls/originate` - Initiate click-to-dial call
- `GET /calls` - List calls for current operator (with pagination)
- `GET /calls/:id` - Get call details
- `GET /calls/stats` - Get operator statistics
- `PATCH /calls/:id/notes` - Update call notes
- `POST /calls/:id/recall` - Recall a number

### Recordings

- `GET /recordings/:callId/stream` - Stream call recording (supports HTTP Range)
- `GET /recordings/:callId/metadata` - Get recording metadata
- `DELETE /recordings/:callId` - Delete recording

## WebSocket Events

### Client → Server

- `authenticate` - Authenticate WebSocket connection
- `get_asterisk_status` - Request Asterisk status
- `join_call_room` - Join a specific call room
- `leave_call_room` - Leave a call room
- `ping` - Health check ping

### Server → Client

- `authenticated` - Authentication successful
- `asterisk_status` - Asterisk server status
- `call_status_update` - Call status changed
- `call_event` - New call event
- `recording_started` - Recording started
- `asterisk_status_change` - Asterisk connection status
- `pong` - Response to ping

## Database Schema

### users Table
- id (UUID, primary key)
- username (varchar, unique)
- password_hash (varchar)
- full_name (varchar)
- email (varchar, unique)
- role (enum: admin, supervisor, operator)
- sip_extension (varchar, unique)
- is_active (boolean)
- last_login (timestamp, nullable)
- created_at (timestamp)
- updated_at (timestamp)

### calls Table
- id (UUID, primary key)
- operator_id (UUID, foreign key)
- client_number (varchar)
- client_name (varchar, nullable)
- direction (enum: inbound, outbound)
- status (enum: initiated, ringing, connected, disconnected, failed, completed)
- asterisk_uniqueid (varchar, unique)
- duration_seconds (integer, nullable)
- started_at (timestamp, nullable)
- ended_at (timestamp, nullable)
- recording_filename (varchar, nullable)
- recording_path (varchar, nullable)
- recording_size_bytes (integer, nullable)
- notes (text, nullable)
- is_recalled (boolean)
- recalled_from_call_id (UUID, nullable)
- recall_count (integer, nullable)
- call_result (varchar, nullable)
- is_recording (boolean)
- created_at (timestamp)
- updated_at (timestamp)

### call_events Table
- id (UUID, primary key)
- call_id (UUID, foreign key)
- event_type (varchar)
- event_data (json, nullable)
- details (text, nullable)
- created_at (timestamp)

## Authentication & Authorization

### Roles

- **Admin**: Full system access, manage users, view all calls and recordings
- **Supervisor**: Manage operators, view all calls and recordings
- **Operator**: View own calls and recordings, make calls

### JWT Token

Tokens are issued on successful login and include:
- User ID (sub)
- Username
- Email
- Role
- SIP Extension

Token expiration: 24 hours

## Error Handling

All endpoints follow standard HTTP error codes:
- 200: Success
- 201: Created
- 204: No Content
- 400: Bad Request
- 401: Unauthorized
- 403: Forbidden
- 404: Not Found
- 409: Conflict
- 500: Internal Server Error

## Asterisk Integration

### Click-to-Dial Flow

1. Client calls `POST /calls/originate` with phone number
2. Backend creates call record in database
3. Asterisk AMI receives `Originate` action
4. Call initiated to operator's SIP extension
5. AMI events update call status in real-time
6. WebSocket gateway broadcasts status to connected clients

### Supported AMI Events

- `OriginateResponse` - Originate action response
- `Newchannel` - New channel created
- `Dial` - Dialing started
- `Bridge` - Channels bridged
- `Hangup` - Channel disconnected
- `VarSet` - Channel variable set
- `MixMonitorStart` - Recording started

## Recording Management

### Recording Storage

Recordings are stored in the path configured by `RECORDINGS_PATH` environment variable (default: `/var/spool/asterisk/monitor`).

### Recording Streaming

The recording endpoint supports HTTP Range requests for seeking:

```bash
curl -H "Range: bytes=0-1023" http://localhost:3000/recordings/{callId}/stream
```

### Recording Security

- Only call operators can access their recordings
- Supervisors and admins can access all recordings
- Recording metadata is logged in call events

## Development

### Running Tests

```bash
npm run test
npm run test:watch
npm run test:cov
```

### Linting & Formatting

```bash
npm run lint
npm run format
```

### Building for Production

```bash
npm run build
npm run start:prod
```

## Deployment

### Docker Build

```bash
docker build -t call-crm-backend:latest .
```

### Environment Variables for Production

```env
NODE_ENV=production
PORT=3000
CORS_ORIGIN=https://yourdomain.com
DB_HOST=db.example.com
DB_PORT=5432
DB_USERNAME=crm_user
DB_PASSWORD=strong_password
DB_NAME=call_center_crm
JWT_SECRET=CHANGE_ME_JWT_SECRET_MIN_32_CHARS_RANDOM
ASTERISK_HOST=asterisk.example.com
ASTERISK_PORT=5038
ASTERISK_USERNAME=admin
ASTERISK_PASSWORD=secure_password
RECORDINGS_PATH=/mnt/recordings
```

### Security Considerations

1. Always use HTTPS in production
2. Use strong JWT secrets
3. Regularly rotate credentials
4. Enable database backups
5. Monitor Asterisk AMI connections
6. Implement rate limiting on API endpoints
7. Use environment-specific secrets management

## Troubleshooting

### Asterisk Connection Issues

1. Verify Asterisk AMI is enabled:
   ```bash
   asterisk -x "manager show settings"
   ```

2. Check AMI credentials in `/etc/asterisk/manager.conf`

3. Ensure firewall allows port 5038

### Database Connection

1. Verify PostgreSQL is running:
   ```bash
   psql -U postgres -h localhost
   ```

2. Check DATABASE_URL environment variable

3. Verify user permissions

### Recording Issues

1. Ensure `RECORDINGS_PATH` directory exists and is writable
2. Check Asterisk has read/write permissions
3. Verify `MixMonitor` is configured in dialplan

## License

Proprietary - All Rights Reserved

## Support

For issues and questions, contact the development team.
