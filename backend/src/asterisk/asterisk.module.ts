import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Call } from '../calls/call.entity';
import { CallEvent } from '../calls/call-event.entity';
import { AsteriskService } from './asterisk.service';
import { AsteriskGateway } from './asterisk.gateway';
import { CallsModule } from '../calls/calls.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Call, CallEvent]),
    forwardRef(() => CallsModule),
  ],
  providers: [AsteriskService, AsteriskGateway],
  exports: [AsteriskService, AsteriskGateway],
})
export class AsteriskModule {}
