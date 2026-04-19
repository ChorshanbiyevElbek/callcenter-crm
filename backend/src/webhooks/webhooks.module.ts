import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { WebhooksController } from './webhooks.controller';
import { Call } from '../calls/call.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Call])],
  controllers: [WebhooksController],
})
export class WebhooksModule {}
