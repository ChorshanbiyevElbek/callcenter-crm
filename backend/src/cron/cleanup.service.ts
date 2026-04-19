import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { DataSource } from 'typeorm';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class CleanupService implements OnModuleInit {
  private readonly logger = new Logger(CleanupService.name);

  constructor(private readonly dataSource: DataSource) {}

  onModuleInit() {
    // Run stale call cleanup every hour (3600000 ms)
    setInterval(() => this.cleanupStaleCalls(), 3_600_000);

    // Run empty recording cleanup every 24 hours (86400000 ms)
    setInterval(() => this.cleanupEmptyRecordings(), 86_400_000);

    this.logger.log('Cleanup service initialized: stale calls (hourly), empty recordings (daily)');
  }

  /**
   * Mark calls stuck in 'initiated' status for more than 5 minutes as 'failed'.
   */
  async cleanupStaleCalls(): Promise<void> {
    try {
      const result = await this.dataSource.query(
        `UPDATE calls SET status = 'failed' WHERE status = 'initiated' AND created_at < NOW() - INTERVAL '5 minutes'`,
      );
      const affected = result?.[1] ?? 0;
      if (affected > 0) {
        this.logger.log(`Cleaned up ${affected} stale initiated call(s)`);
      }
    } catch (error) {
      this.logger.error('Failed to clean up stale calls', error?.stack || error);
    }
  }

  /**
   * Delete empty recording files (44 bytes = bare WAV header) from disk.
   */
  async cleanupEmptyRecordings(): Promise<void> {
    const recordingsDir = process.env.RECORDINGS_PATH || path.join(process.cwd(), 'recordings');

    if (!fs.existsSync(recordingsDir)) {
      return;
    }

    try {
      const files = fs.readdirSync(recordingsDir);
      let deletedCount = 0;

      for (const file of files) {
        const filePath = path.join(recordingsDir, file);
        try {
          const stat = fs.statSync(filePath);
          if (stat.isFile() && stat.size <= 44) {
            fs.unlinkSync(filePath);
            deletedCount++;
          }
        } catch {
          // Skip files we can't stat or delete
        }
      }

      if (deletedCount > 0) {
        this.logger.log(`Deleted ${deletedCount} empty recording file(s)`);
      }
    } catch (error) {
      this.logger.error('Failed to clean up empty recordings', error?.stack || error);
    }
  }
}
