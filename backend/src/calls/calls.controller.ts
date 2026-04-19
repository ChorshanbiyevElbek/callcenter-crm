import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
  Request,
  Query,
  HttpCode,
  BadRequestException,
} from '@nestjs/common';
import { CallsService } from './calls.service';
import { AsteriskService } from '../asterisk/asterisk.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '../users/user.entity';
import { OriginateCallDto } from './dto/originate-call.dto';
import { CallFilterDto } from './dto/call-filter.dto';

@Controller('calls')
@UseGuards(JwtAuthGuard)
export class CallsController {
  constructor(
    private callsService: CallsService,
    private asteriskService: AsteriskService,
  ) {}

  @Post('originate')
  @HttpCode(201)
  async originateCall(
    @Body() originateCallDto: OriginateCallDto,
    @Request() req: any,
  ) {
    const operatorId = req.user.sub;
    const sipExtension = req.user.sip_extension;

    if (!sipExtension) {
      throw new BadRequestException('Operator has no SIP extension assigned');
    }

    const call = await this.callsService.createCall(
      operatorId,
      originateCallDto.client_number,
      originateCallDto.client_name,
      undefined,
      originateCallDto.call_result,
    );

    try {
      await this.asteriskService.originate(
        sipExtension,
        originateCallDto.client_number,
        sipExtension,
      );
    } catch (error) {
      console.error('Failed to originate call via Asterisk:', error);
      throw new BadRequestException('Failed to initiate call through Asterisk');
    }

    return call;
  }

  @Get('stats')
  @HttpCode(200)
  async getOperatorStats(@Request() req: any) {
    const operatorId = req.user.sub;
    return this.callsService.getOperatorStats(operatorId);
  }

  @Get('stats/all')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPERVISOR)
  @HttpCode(200)
  async getAllStats() {
    return this.callsService.getAllStats();
  }

  @Get()
  @HttpCode(200)
  async listCalls(
    @Request() req: any,
    @Query() filters: CallFilterDto,
  ) {
    const operatorId = req.user.sub;
    const { calls, total } = await this.callsService.getCallsForOperator(operatorId, filters);

    return {
      data: calls,
      total,
      skip: filters.skip || 0,
      take: filters.take || 50,
    };
  }

  @Get('all')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPERVISOR)
  @HttpCode(200)
  async getAllCalls(@Query() filters: CallFilterDto) {
    const query = this.callsService.getAllCallsQuery(filters);
    const [calls, total] = await query.getManyAndCount();
    return { data: calls, total, skip: filters.skip || 0, take: filters.take || 100 };
  }

  @Delete('bulk')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @HttpCode(200)
  async bulkDeleteCalls(@Body() body: { ids: string[] }) {
    return this.callsService.bulkDelete(body.ids);
  }

  @Delete('clear-history')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @HttpCode(200)
  async clearCallHistory(@Body() body: { older_than_days?: number }) {
    const days = body?.older_than_days !== undefined ? body.older_than_days : 90;
    return this.callsService.clearOldCalls(days);
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @HttpCode(200)
  async deleteCall(@Param('id') id: string) {
    await this.callsService.delete(id);
    return { success: true };
  }

  @Get(':id')
  @HttpCode(200)
  async getCall(@Param('id') id: string, @Request() req: any) {
    const call = await this.callsService.findById(id);

    if (call.operator_id !== req.user.sub && req.user.role === UserRole.OPERATOR) {
      throw new BadRequestException('You can only view your own calls');
    }

    return call;
  }

  @Patch(':id/notes')
  @HttpCode(200)
  async updateNotes(
    @Param('id') id: string,
    @Body() body: { notes: string },
    @Request() req: any,
  ) {
    const call = await this.callsService.findById(id);

    if (call.operator_id !== req.user.sub && req.user.role === UserRole.OPERATOR) {
      throw new BadRequestException('You can only update your own calls');
    }

    return this.callsService.updateNotes(id, body.notes);
  }

  @Post(':id/recall')
  @HttpCode(201)
  async recallCall(@Param('id') id: string, @Request() req: any) {
    const call = await this.callsService.findById(id);

    if (call.operator_id !== req.user.sub && req.user.role === UserRole.OPERATOR) {
      throw new BadRequestException('You can only recall your own calls');
    }

    const sipExtension = req.user.sip_extension;

    if (!sipExtension) {
      throw new BadRequestException('Operator has no SIP extension assigned');
    }

    const recalledCall = await this.callsService.recallNumber(
      req.user.sub,
      call.client_number,
      id,
    );

    try {
      await this.asteriskService.originate(
        sipExtension,
        call.client_number,
        sipExtension,
      );
    } catch (error) {
      console.error('Failed to originate recall via Asterisk:', error);
      throw new BadRequestException('Failed to initiate recall through Asterisk');
    }

    return recalledCall;
  }
}
