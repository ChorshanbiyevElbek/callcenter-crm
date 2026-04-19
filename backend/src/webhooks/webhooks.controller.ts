import { Controller, Get, Query, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Call, CallStatus, CallDirection } from '../calls/call.entity';

@Controller('webhooks')
export class WebhooksController {
  private readonly logger = new Logger(WebhooksController.name);

  constructor(
    @InjectRepository(Call)
    private callsRepository: Repository<Call>,
  ) {}

  @Get('call-end')
  async handleCallEnd(
    @Query('operator') operator: string,
    @Query('file') file: string,
    @Query('status') status: string,
    @Query('duration') duration: string,
  ) {
    this.logger.log(
      `[CDR] op=${operator} file=${file} status=${status} dur=${duration}s`,
    );

    if (!file) return 'ok';

    const dialStatus = this.mapDialStatus(status);
    const dur = parseInt(duration) || 0;

    try {
      // 1. Avval recording_filename bo'yicha qidirish
      let call = await this.callsRepository.findOne({
        where: { recording_filename: file },
      });

      // 2. Topilmasa — operator extension bo'yicha oxirgi "initiated" call (CRM dan yaratilgan)
      if (!call && operator) {
        call = await this.callsRepository
          .createQueryBuilder('call')
          .leftJoinAndSelect('call.operator', 'op')
          .where('op.sip_extension = :ext', { ext: operator })
          .andWhere('call.status = :status', { status: CallStatus.INITIATED })
          .andWhere('call.operator_id IS NOT NULL')
          .andWhere('call.recording_filename IS NULL')
          .orderBy('call.created_at', 'DESC')
          .getOne();
      }

      if (call) {
        // Mavjud call ni yangilash
        call.status = dialStatus;
        call.duration_seconds = dur;
        call.recording_filename = file;
        call.recording_path = file;
        call.is_recording = true;
        call.ended_at = new Date();
        if (!call.started_at) {
          call.started_at = new Date(Date.now() - dur * 1000);
        }
        await this.callsRepository.save(call);
        this.logger.log(`[CDR] Updated call ${call.id} -> ${dialStatus}`);
      } else {
        // Yangi call yaratish (softphone-to-softphone, CRM siz)
        const direction = file.startsWith('in_')
          ? CallDirection.INBOUND
          : CallDirection.OUTBOUND;

        // Fayl nomidan destination ni aniqlash: crm_1001_to_1002_... yoki op1001_...
        let clientNumber = 'unknown';
        const crmMatch = file.match(/crm_\d+_to_(\d+)_/);
        const opMatch = file.match(/op(\d+)_/);
        if (crmMatch) clientNumber = crmMatch[1];
        else if (opMatch) clientNumber = opMatch[1];

        const newCall = this.callsRepository.create({
          client_number: clientNumber,
          direction,
          status: dialStatus,
          duration_seconds: dur,
          recording_filename: file,
          recording_path: file,
          is_recording: true,
          ended_at: new Date(),
          started_at: new Date(Date.now() - dur * 1000),
        });
        await this.callsRepository.save(newCall);
        this.logger.log(`[CDR] Created new call for file=${file}`);
      }
    } catch (error) {
      this.logger.error('Error handling call-end webhook:', error);
    }

    return 'ok';
  }

  private mapDialStatus(asteriskStatus: string): CallStatus {
    switch (asteriskStatus?.toUpperCase()) {
      case 'ANSWERED':
      case 'ANSWER':
        return CallStatus.COMPLETED;
      case 'NO ANSWER':
      case 'NOANSWER':
        return CallStatus.FAILED;
      case 'BUSY':
        return CallStatus.DISCONNECTED;
      case 'CANCEL':
        return CallStatus.FAILED;
      case 'CONGESTION':
        return CallStatus.FAILED;
      default:
        return CallStatus.DISCONNECTED;
    }
  }
}
