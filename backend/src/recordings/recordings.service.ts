import { Injectable, NotFoundException, ForbiddenException, InternalServerErrorException } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { CallsService } from '../calls/calls.service';
import { UsersService } from '../users/users.service';

@Injectable()
export class RecordingsService {
  private recordingsPath: string;

  constructor(
    private callsService: CallsService,
    private usersService: UsersService,
  ) {
    this.recordingsPath = process.env.RECORDINGS_PATH || '/var/recordings';
  }

  async getRecordingStream(callId: string, userId: string, range?: string): Promise<{
    stream: fs.ReadStream;
    contentType: string;
    contentLength: number;
    headers?: Record<string, string>;
  }> {
    const call = await this.callsService.findById(callId);

    if (!call) {
      throw new NotFoundException(`Call with ID ${callId} not found`);
    }

    if (call.operator_id !== userId) {
      const user = await this.usersService.findById(userId);
      if (!user || (user.role !== 'admin' && user.role !== 'supervisor')) {
        throw new ForbiddenException('You do not have permission to access this recording');
      }
    }

    if (!call.recording_filename && !call.recording_path) {
      throw new NotFoundException('No recording available for this call');
    }

    const filename = call.recording_filename || call.recording_path;
    const recordingPath = path.resolve(this.recordingsPath, filename);

    if (!fs.existsSync(recordingPath)) {
      throw new NotFoundException('Recording file not found on disk');
    }

    const stats = fs.statSync(recordingPath);
    const fileSize = stats.size;

    let stream: fs.ReadStream;
    let contentLength: number;
    let contentRange: string | undefined;

    if (range) {
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;

      if (start >= fileSize || end >= fileSize || start > end) {
        throw new InternalServerErrorException('Invalid range request');
      }

      stream = fs.createReadStream(recordingPath, { start, end });
      contentLength = end - start + 1;
      contentRange = `bytes ${start}-${end}/${fileSize}`;
    } else {
      stream = fs.createReadStream(recordingPath);
      contentLength = fileSize;
    }

    const headers: Record<string, string> = {
      'Content-Type': 'audio/wav',
      'Accept-Ranges': 'bytes',
    };

    if (contentRange) {
      headers['Content-Range'] = contentRange;
    }

    return {
      stream,
      contentType: 'audio/wav',
      contentLength,
      headers,
    };
  }

  async getRecordingMetadata(callId: string, userId: string): Promise<{
    filename: string;
    size: number;
    created_at: Date;
    duration: number | null;
  }> {
    const call = await this.callsService.findById(callId);

    if (!call) {
      throw new NotFoundException(`Call with ID ${callId} not found`);
    }

    if (call.operator_id !== userId) {
      const user = await this.usersService.findById(userId);
      if (!user || (user.role !== 'admin' && user.role !== 'supervisor')) {
        throw new ForbiddenException('You do not have permission to access this recording');
      }
    }

    if (!call.recording_filename && !call.recording_path) {
      throw new NotFoundException('No recording available for this call');
    }

    const filename = call.recording_filename || call.recording_path;
    const recordingPath = path.resolve(this.recordingsPath, filename);

    if (!fs.existsSync(recordingPath)) {
      throw new NotFoundException('Recording file not found on disk');
    }

    const stats = fs.statSync(recordingPath);

    return {
      filename: call.recording_filename || path.basename(recordingPath),
      size: stats.size,
      created_at: stats.birthtime,
      duration: call.duration_seconds || null,
    };
  }

  async deleteRecording(callId: string, userId: string): Promise<void> {
    const call = await this.callsService.findById(callId);

    if (!call) {
      throw new NotFoundException(`Call with ID ${callId} not found`);
    }

    if (call.operator_id !== userId) {
      const user = await this.usersService.findById(userId);
      if (!user || (user.role !== 'admin' && user.role !== 'supervisor')) {
        throw new ForbiddenException('You do not have permission to delete this recording');
      }
    }

    if (!call.recording_filename && !call.recording_path) {
      throw new NotFoundException('No recording available for this call');
    }

    const filename = call.recording_filename || call.recording_path;
    const recordingPath = path.resolve(this.recordingsPath, filename);

    if (fs.existsSync(recordingPath)) {
      fs.unlinkSync(recordingPath);
    }

    call.recording_path = null;
    call.recording_filename = null;
    call.recording_size_bytes = null;
  }

  getRecordingsPath(): string {
    return this.recordingsPath;
  }
}
