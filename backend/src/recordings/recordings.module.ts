import { Module } from '@nestjs/common';
import { CallsModule } from '../calls/calls.module';
import { UsersModule } from '../users/users.module';
import { RecordingsService } from './recordings.service';
import { RecordingsController } from './recordings.controller';

@Module({
  imports: [CallsModule, UsersModule],
  providers: [RecordingsService],
  controllers: [RecordingsController],
  exports: [RecordingsService],
})
export class RecordingsModule {}
