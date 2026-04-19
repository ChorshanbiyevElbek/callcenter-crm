import {
  Controller,
  Get,
  Delete,
  Param,
  UseGuards,
  Request,
  Response,
  HttpCode,
  Header,
} from '@nestjs/common';
import { Response as ExpressResponse } from 'express';
import { RecordingsService } from './recordings.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('recordings')
@UseGuards(JwtAuthGuard)
export class RecordingsController {
  constructor(private recordingsService: RecordingsService) {}

  @Get(':callId/stream')
  @HttpCode(200)
  async streamRecording(
    @Param('callId') callId: string,
    @Request() req: any,
    @Response() res: ExpressResponse,
  ) {
    const userId = req.user.sub;
    const range = req.headers.range;

    const { stream, contentType, contentLength, headers } =
      await this.recordingsService.getRecordingStream(callId, userId, range);

    res.set({
      'Content-Type': contentType,
      'Content-Length': contentLength,
      ...(headers || {}),
    });

    if (range) {
      res.status(206);
    }

    stream.pipe(res);

    stream.on('error', (error) => {
      console.error('Error streaming recording:', error);
      if (!res.headersSent) {
        res.status(500).json({ error: 'Error streaming recording' });
      }
    });
  }

  @Get(':callId/metadata')
  @HttpCode(200)
  async getRecordingMetadata(
    @Param('callId') callId: string,
    @Request() req: any,
  ) {
    const userId = req.user.sub;
    return this.recordingsService.getRecordingMetadata(callId, userId);
  }

  @Delete(':callId')
  @HttpCode(204)
  async deleteRecording(
    @Param('callId') callId: string,
    @Request() req: any,
  ) {
    const userId = req.user.sub;
    await this.recordingsService.deleteRecording(callId, userId);
  }
}
