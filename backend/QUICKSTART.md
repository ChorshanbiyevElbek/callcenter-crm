# Quick Start Guide

## Prerequisites

- Node.js 20+ or Docker
- PostgreSQL 16+ (or use Docker Compose)
- Asterisk PBX (or use Docker Compose)

## Option 1: Docker Compose (Recommended for Development)

### Start All Services

```bash
docker-compose up
```

This will start:
- PostgreSQL database (port 5432)
- Asterisk PBX (port 5038, 5060)
- NestJS backend (port 3000)

Wait for all services to be healthy (~30 seconds).

### Access the Application

- API: http://localhost:3000
- PostgreSQL: localhost:5432

### Test Credentials

After services are running, you can login with:

- **Admin**: `admin` / `admin123`
- **Supervisor**: `supervisor` / `supervisor123`
- **Operator**: `operator1` / `operator123`

## Option 2: Local Development

### Install Dependencies

```bash
npm install
```

### Setup Environment

```bash
cp .env.example .env
```

Edit `.env` with your local settings:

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
```

### Start PostgreSQL

```bash
# Using Docker
docker run --name postgres -e POSTGRES_PASSWORD=postgres -p 5432:5432 -d postgres:16-alpine

# Or use your system PostgreSQL installation
```

### Start Asterisk (Optional)

Asterisk should be running separately with AMI enabled. Update `.env` with correct Asterisk credentials.

### Run the Application

```bash
npm run start:dev
```

The API will be available at http://localhost:3000

### Seed Database (Optional)

```bash
npm run build
npx ts-node src/database.seed.ts
```

This creates default users for testing.

## Testing the API

### Login

```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "operator1",
    "password": "operator123"
  }'
```

Response:
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {...},
  "expires_in": 86400
}
```

### Use the Token

```bash
curl -X GET http://localhost:3000/users/me \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

### Make a Call

```bash
curl -X POST http://localhost:3000/calls/originate \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "client_number": "+1234567890",
    "client_name": "John Doe"
  }'
```

## Common Commands

### Development

```bash
npm run start:dev        # Start with hot reload
npm run lint            # Run ESLint
npm run format          # Format code with Prettier
npm run build           # Build for production
```

### Testing

```bash
npm test               # Run unit tests
npm run test:watch    # Run tests in watch mode
npm run test:cov      # Generate coverage report
```

### Database

```bash
# View logs
docker-compose logs -f postgres

# Access PostgreSQL
docker-compose exec postgres psql -U postgres call_center_crm

# Reset database
docker-compose down -v
docker-compose up
```

## WebSocket Connection Example

```javascript
const io = require('socket.io-client');

const socket = io('http://localhost:3000', {
  extraHeaders: {
    Authorization: `Bearer ${token}`
  }
});

socket.on('connect', () => {
  console.log('Connected to WebSocket');

  // Authenticate
  socket.emit('authenticate', {
    userId: 'user-id',
    token: 'jwt-token'
  });
});

socket.on('authenticated', (data) => {
  console.log('Authenticated:', data);

  // Join a call room
  socket.emit('join_call_room', {
    callId: 'call-id'
  });
});

socket.on('call_status_update', (data) => {
  console.log('Call Status:', data);
});

socket.on('asterisk_status', (data) => {
  console.log('Asterisk Status:', data);
});
```

## Troubleshooting

### Database Connection Error

```
Error: connect ECONNREFUSED 127.0.0.1:5432
```

**Solution:** Ensure PostgreSQL is running:
```bash
docker-compose logs postgres
```

### Asterisk Connection Error

```
Error: Asterisk AMI is not connected
```

**Solution:**
1. Check Asterisk is running: `docker-compose logs asterisk`
2. Verify AMI credentials in `.env`
3. Ensure port 5038 is accessible

### TypeORM Sync Errors

```
EntityMetadataNotFound: No metadata for "User" was found.
```

**Solution:** Rebuild and restart:
```bash
npm run build
docker-compose restart backend
```

## Production Deployment

### Build Docker Image

```bash
docker build -t call-crm-backend:1.0.0 .
```

### Deploy to Kubernetes or Docker Swarm

```bash
docker push your-registry/call-crm-backend:1.0.0
```

### Environment for Production

```env
NODE_ENV=production
PORT=3000
CORS_ORIGIN=https://yourdomain.com
DB_HOST=db.production.local
DB_PORT=5432
DB_USERNAME=crm_user
DB_PASSWORD=STRONG_PASSWORD
DB_NAME=call_center_crm
JWT_SECRET=CHANGE_ME_JWT_SECRET_MIN_32_CHARS_RANDOM
ASTERISK_HOST=asterisk.production.local
ASTERISK_PORT=5038
ASTERISK_USERNAME=admin
ASTERISK_PASSWORD=SECURE_PASSWORD
RECORDINGS_PATH=/mnt/recordings
```

## Next Steps

1. Review [API.md](./API.md) for complete API documentation
2. Review [README.md](./README.md) for architecture details
3. Set up frontend application (if applicable)
4. Configure Asterisk dialplan for click-to-dial
5. Test recording functionality
6. Deploy to production infrastructure

## Support

For issues:
1. Check logs: `docker-compose logs -f backend`
2. Verify environment variables: `cat .env`
3. Test database: `docker-compose exec postgres psql -U postgres call_center_crm`
4. Check API: `curl http://localhost:3000/health`

## Resources

- NestJS Docs: https://docs.nestjs.com
- TypeORM Docs: https://typeorm.io
- Socket.IO Docs: https://socket.io/docs
- Asterisk AMI: https://wiki.asterisk.org/wiki/display/AST/AMI
