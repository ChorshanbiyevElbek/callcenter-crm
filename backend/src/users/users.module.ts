import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './user.entity';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { AsteriskModule } from '../asterisk/asterisk.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([User]),
    forwardRef(() => AsteriskModule),
  ],
  providers: [UsersService],
  controllers: [UsersController],
  exports: [UsersService],
})
export class UsersModule {}
