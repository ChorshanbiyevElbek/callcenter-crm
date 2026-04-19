import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayInit,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';
import { AsteriskService } from './asterisk.service';
import { CallsService } from '../calls/calls.service';

@WebSocketGateway({
  cors: {
    origin: process.env.CORS_ORIGIN || 'http://localhost:3001',
    credentials: true,
  },
})
export class AsteriskGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(AsteriskGateway.name);
  private userSockets: Map<string, Set<string>> = new Map();

  constructor(
    private asteriskService: AsteriskService,
    private callsService: CallsService,
  ) {}

  afterInit(server: Server) {
    this.logger.log('WebSocket Gateway initialized');
  }

  handleConnection(client: Socket) {
    this.logger.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);

    for (const [userId, sockets] of this.userSockets.entries()) {
      if (sockets.has(client.id)) {
        sockets.delete(client.id);
        if (sockets.size === 0) {
          this.userSockets.delete(userId);
        }
      }
    }
  }

  @SubscribeMessage('authenticate')
  handleAuthenticate(client: Socket, data: { userId: string; token: string }) {
    const { userId, token } = data;

    if (!userId || !token) {
      client.emit('error', { message: 'Missing userId or token' });
      return;
    }

    if (!this.userSockets.has(userId)) {
      this.userSockets.set(userId, new Set());
    }

    this.userSockets.get(userId)!.add(client.id);
    client.data.userId = userId;

    client.emit('authenticated', { success: true });
    this.logger.log(`User ${userId} authenticated via WebSocket`);
  }

  @SubscribeMessage('get_asterisk_status')
  async handleGetAsteriskStatus(client: Socket) {
    const isConnected = this.asteriskService.isAmiConnected();

    try {
      const version = await this.asteriskService.getAsteriskVersion();
      const channels = await this.asteriskService.getChannels();

      client.emit('asterisk_status', {
        connected: isConnected,
        version,
        activeChannels: channels.length,
      });
    } catch (error) {
      this.logger.error('Error getting Asterisk status:', error);
      client.emit('asterisk_status', {
        connected: isConnected,
        version: 'Unknown',
        activeChannels: 0,
        error: 'Failed to get status',
      });
    }
  }

  @SubscribeMessage('join_call_room')
  handleJoinCallRoom(client: Socket, data: { callId: string }) {
    const { callId } = data;

    if (!callId) {
      client.emit('error', { message: 'Missing callId' });
      return;
    }

    const roomName = `call_${callId}`;
    client.join(roomName);

    this.logger.log(`Client ${client.id} joined room ${roomName}`);
    client.emit('joined_call_room', { callId, success: true });
  }

  @SubscribeMessage('leave_call_room')
  handleLeaveCallRoom(client: Socket, data: { callId: string }) {
    const { callId } = data;

    if (!callId) {
      client.emit('error', { message: 'Missing callId' });
      return;
    }

    const roomName = `call_${callId}`;
    client.leave(roomName);

    this.logger.log(`Client ${client.id} left room ${roomName}`);
    client.emit('left_call_room', { callId, success: true });
  }

  @SubscribeMessage('ping')
  handlePing(client: Socket) {
    client.emit('pong');
  }

  emitCallStatusUpdate(callId: string, userId: string, status: string, callData: any) {
    const roomName = `call_${callId}`;
    const userSockets = this.userSockets.get(userId);

    if (userSockets && userSockets.size > 0) {
      this.server.to(roomName).emit('call_status_update', {
        callId,
        status,
        data: callData,
        timestamp: new Date(),
      });
    }
  }

  emitCallEvent(callId: string, userId: string, eventType: string, eventData: any) {
    const roomName = `call_${callId}`;
    const userSockets = this.userSockets.get(userId);

    if (userSockets && userSockets.size > 0) {
      this.server.to(roomName).emit('call_event', {
        callId,
        eventType,
        data: eventData,
        timestamp: new Date(),
      });
    }
  }

  emitRecordingStarted(callId: string, userId: string, recordingPath: string, filename: string) {
    const roomName = `call_${callId}`;
    const userSockets = this.userSockets.get(userId);

    if (userSockets && userSockets.size > 0) {
      this.server.to(roomName).emit('recording_started', {
        callId,
        recordingPath,
        filename,
        timestamp: new Date(),
      });
    }
  }

  emitAsteriskStatusChange(status: boolean, message: string) {
    this.server.emit('asterisk_status_change', {
      connected: status,
      message,
      timestamp: new Date(),
    });
  }

  broadcast(event: string, data: any) {
    this.server.emit(event, {
      ...data,
      timestamp: new Date(),
    });
  }

  broadcastToUser(userId: string, event: string, data: any) {
    const userSockets = this.userSockets.get(userId);

    if (userSockets) {
      for (const socketId of userSockets) {
        this.server.to(socketId).emit(event, {
          ...data,
          timestamp: new Date(),
        });
      }
    }
  }
}
