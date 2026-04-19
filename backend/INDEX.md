# Call Center CRM Backend - Index

## Quick Navigation

### Getting Started
1. **[QUICKSTART.md](./QUICKSTART.md)** - Fast setup guide (5 minutes)
2. **[README.md](./README.md)** - Full project documentation

### Development
3. **[src/main.ts](./src/main.ts)** - Application bootstrap
4. **[src/app.module.ts](./src/app.module.ts)** - Root module

### API Reference
5. **[API.md](./API.md)** - Complete API documentation with examples

### Architecture & Implementation
6. **[IMPLEMENTATION_SUMMARY.md](./IMPLEMENTATION_SUMMARY.md)** - Full implementation details
7. **[FILE_CHECKLIST.md](./FILE_CHECKLIST.md)** - All files verification

### Configuration
8. **.env.example** - Environment variables template
9. **docker-compose.yml** - Docker stack definition
10. **Dockerfile** - Application container build

## Module Structure

### Authentication
```
src/auth/
├── auth.module.ts
├── auth.service.ts          # JWT generation, password hashing
├── auth.controller.ts       # /auth/login, /auth/validate
├── decorators/roles.decorator.ts
├── dto/login.dto.ts
├── guards/
│   ├── jwt-auth.guard.ts
│   ├── local-auth.guard.ts
│   └── roles.guard.ts
└── strategies/
    ├── jwt.strategy.ts
    └── local.strategy.ts
```

### Users
```
src/users/
├── user.entity.ts           # User database schema
├── users.module.ts
├── users.service.ts         # User CRUD operations
└── users.controller.ts      # /users endpoints
```

### Calls
```
src/calls/
├── call.entity.ts           # Call database schema
├── call-event.entity.ts     # Call event tracking
├── calls.module.ts
├── calls.service.ts         # Call operations & statistics
├── calls.controller.ts      # /calls endpoints
└── dto/
    ├── originate-call.dto.ts     # Click-to-dial
    └── call-filter.dto.ts        # Filtering & pagination
```

### Asterisk Integration
```
src/asterisk/
├── asterisk.module.ts
├── asterisk.service.ts      # AMI connection & event handling
└── asterisk.gateway.ts      # WebSocket real-time updates
```

### Recordings
```
src/recordings/
├── recordings.module.ts
├── recordings.service.ts    # File streaming, security
└── recordings.controller.ts # /recordings endpoints
```

### Utilities
```
src/
├── main.ts                  # Bootstrap
├── app.module.ts           # Root module
├── health.controller.ts    # Health checks
├── database.seed.ts        # Test data
└── config/
    └── database.config.ts  # Database connection
```

## File Categories

### Core Files (Implement These First)
1. package.json + tsconfig.json
2. src/main.ts + src/app.module.ts
3. src/config/database.config.ts
4. User management (auth + users modules)
5. Call management (calls module)
6. Asterisk integration
7. Recordings & health checks

### Supporting Files
- Docker files (Dockerfile, docker-compose.yml)
- Configuration (eslintrc, prettierrc)
- Documentation

## API Quick Reference

### Authentication
```
POST   /auth/login              # Get JWT token
POST   /auth/validate           # Validate token
```

### Users
```
GET    /users/me                # Current user profile
GET    /users                   # All users (admin/supervisor)
GET    /users/active            # Active operators
GET    /users/:id               # User details
PATCH  /users/:id               # Update user
PATCH  /users/:id/toggle-active # Activate/deactivate
```

### Calls
```
POST   /calls/originate         # Click-to-dial
GET    /calls                   # My calls (paginated, filtered)
GET    /calls/:id               # Call details
GET    /calls/stats             # My statistics
PATCH  /calls/:id/notes         # Update notes
POST   /calls/:id/recall        # Recall number
```

### Recordings
```
GET    /recordings/:callId/stream      # Stream audio (Range support)
GET    /recordings/:callId/metadata    # Recording info
DELETE /recordings/:callId             # Delete recording
```

### Health
```
GET    /health                  # Full status
GET    /health/ready            # Ready for traffic
```

## WebSocket Events

### Emit to Server
- `authenticate` - Login via WebSocket
- `get_asterisk_status` - Request Asterisk status
- `join_call_room` - Subscribe to call updates
- `leave_call_room` - Unsubscribe from call
- `ping` - Keep-alive check

### Listen for Events
- `call_status_update` - Call status changed
- `call_event` - New call event
- `recording_started` - Recording began
- `asterisk_status_change` - Asterisk status
- `authenticated` - Login successful

## Database Tables

### users
- id (UUID)
- username, password_hash, email (unique)
- full_name, role, sip_extension (unique)
- is_active, last_login
- created_at, updated_at

### calls
- id (UUID)
- operator_id (FK to users)
- client_number, client_name
- direction, status
- asterisk_uniqueid (unique)
- duration_seconds, started_at, ended_at
- recording_filename, recording_path, recording_size_bytes
- notes, is_recalled, recall_count
- created_at, updated_at

### call_events
- id (UUID)
- call_id (FK)
- event_type, event_data (JSON)
- created_at

## Development Workflow

1. **Setup**: `npm install && docker-compose up`
2. **Code**: Edit files in `src/`
3. **Test**: `npm run test` or test via API
4. **Build**: `npm run build`
5. **Deploy**: `npm run start:prod` or push Docker image

## Common Tasks

### Start Development
```bash
docker-compose up  # or: npm install && npm run start:dev
```

### Run Tests
```bash
npm test
```

### Build for Production
```bash
npm run build
docker build -t call-crm:latest .
```

### Seed Database
```bash
npx ts-node src/database.seed.ts
```

### Format Code
```bash
npm run format
npm run lint
```

## Key Endpoints for Testing

### Login
```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"operator1","password":"operator123"}'
```

### Make a Call
```bash
curl -X POST http://localhost:3000/calls/originate \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"client_number":"+1234567890"}'
```

### Get Call Stats
```bash
curl -X GET http://localhost:3000/calls/stats \
  -H "Authorization: Bearer TOKEN"
```

## Troubleshooting

### Database Connection Failed
- Check PostgreSQL: `docker-compose logs postgres`
- Verify .env database settings
- Ensure port 5432 is available

### Asterisk Connection Failed
- Check Asterisk: `docker-compose logs asterisk`
- Verify AMI credentials in .env
- Ensure port 5038 is available

### API Not Starting
- Check logs: `docker-compose logs backend`
- Verify all env vars in .env
- Try rebuild: `npm run build && docker-compose restart backend`

## Performance Tips

1. **Database**: Create indexes on frequently queried columns
2. **Caching**: Add @nestjs/cache-manager for call history
3. **Rate Limiting**: Use express-rate-limit on /calls/originate
4. **Logging**: Add nestjs-pino for performance monitoring
5. **Clustering**: Run multiple Node.js processes with PM2

## Security Checklist

- [x] Passwords hashed with bcrypt
- [x] JWT tokens with expiration
- [x] Role-based access control
- [x] Input validation
- [x] CORS configured
- [x] No hardcoded secrets
- [x] SQL injection protection (TypeORM)
- [x] Recording access control

## Next Steps

1. Review [QUICKSTART.md](./QUICKSTART.md) for setup
2. Start services: `docker-compose up`
3. Test login endpoint
4. Configure Asterisk dialplan
5. Test click-to-dial
6. Review [API.md](./API.md) for all endpoints

## Support Files Reference

| File | Purpose |
|------|---------|
| README.md | Full documentation |
| API.md | API reference |
| QUICKSTART.md | Setup guide |
| IMPLEMENTATION_SUMMARY.md | Implementation details |
| FILE_CHECKLIST.md | File verification |
| INDEX.md | This file |
| .env.example | Environment template |
| docker-compose.yml | Docker stack |
| package.json | Dependencies |
| tsconfig.json | TypeScript config |

## Database Diagrams

```
users
  ├── id (PK, UUID)
  ├── username (unique)
  ├── password_hash
  ├── role (enum)
  └── sip_extension (unique)
       ↑
       │ (FK)
       │
calls
  ├── id (PK, UUID)
  ├── operator_id
  ├── status (enum)
  ├── recording_path
  └── timestamps
       │
       └→ call_events
          ├── event_type
          ├── event_data (JSON)
          └── created_at
```

## License & Contact

Proprietary - All Rights Reserved

For questions or issues, refer to documentation or contact development team.
