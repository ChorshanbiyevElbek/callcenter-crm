import { Injectable, NotFoundException, BadRequestException, InternalServerErrorException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, Like, ILike, In, LessThan } from 'typeorm';
import { Call, CallStatus, CallDirection } from './call.entity';
import { CallEvent } from './call-event.entity';
import { CallFilterDto } from './dto/call-filter.dto';

@Injectable()
export class CallsService {
  constructor(
    @InjectRepository(Call)
    private callsRepository: Repository<Call>,
    @InjectRepository(CallEvent)
    private callEventsRepository: Repository<CallEvent>,
  ) {}

  async createCall(
    operatorId: string,
    clientNumber: string,
    clientName?: string,
    direction: CallDirection = CallDirection.OUTBOUND,
    callResult?: string,
  ): Promise<Call> {
    try {
      const call = this.callsRepository.create({
        operator_id: operatorId,
        client_number: clientNumber,
        client_name: clientName,
        direction,
        status: CallStatus.INITIATED,
        call_result: callResult,
        recall_count: 0,
      });

      return await this.callsRepository.save(call);
    } catch (error) {
      throw new InternalServerErrorException('Failed to create call record');
    }
  }

  async findById(id: string): Promise<Call> {
    const call = await this.callsRepository.findOne({
      where: { id },
      relations: ['operator', 'events'],
    });

    if (!call) {
      throw new NotFoundException(`Call with ID ${id} not found`);
    }

    return call;
  }

  async findByAsteriskUniqueId(uniqueId: string): Promise<Call | null> {
    return this.callsRepository.findOne({
      where: { asterisk_uniqueid: uniqueId },
      relations: ['operator', 'events'],
    });
  }

  async updateStatus(callId: string, status: CallStatus): Promise<Call> {
    const call = await this.findById(callId);

    call.status = status;

    if (status === CallStatus.CONNECTED && !call.started_at) {
      call.started_at = new Date();
    }

    if (status === CallStatus.COMPLETED || status === CallStatus.DISCONNECTED) {
      if (!call.ended_at) {
        call.ended_at = new Date();
      }

      if (call.started_at && !call.duration_seconds) {
        const durationMs = call.ended_at.getTime() - call.started_at.getTime();
        call.duration_seconds = Math.round(durationMs / 1000);
      }
    }

    return await this.callsRepository.save(call);
  }

  async updateAsteriskUniqueId(callId: string, uniqueId: string): Promise<Call> {
    const call = await this.findById(callId);
    call.asterisk_uniqueid = uniqueId;
    return await this.callsRepository.save(call);
  }

  async updateRecording(
    callId: string,
    recordingFilename: string,
    recordingPath: string,
    recordingSize?: number,
  ): Promise<Call> {
    const call = await this.findById(callId);
    call.recording_filename = recordingFilename;
    call.recording_path = recordingPath;
    call.recording_size_bytes = recordingSize || null;
    call.is_recording = true;
    return await this.callsRepository.save(call);
  }

  async setRecordingFlag(callId: string, isRecording: boolean): Promise<Call> {
    const call = await this.findById(callId);
    call.is_recording = isRecording;
    return await this.callsRepository.save(call);
  }

  async updateNotes(callId: string, notes: string): Promise<Call> {
    const call = await this.findById(callId);
    call.notes = notes;
    return await this.callsRepository.save(call);
  }

  async getCallsForOperator(
    operatorId: string,
    filters: CallFilterDto,
  ): Promise<{ calls: Call[]; total: number }> {
    const query = this.callsRepository.createQueryBuilder('call');

    query.where('call.operator_id = :operatorId', { operatorId });

    if (filters.status) {
      query.andWhere('call.status = :status', { status: filters.status });
    }

    if (filters.direction) {
      query.andWhere('call.direction = :direction', { direction: filters.direction });
    }

    if (filters.client_number) {
      query.andWhere('call.client_number ILIKE :clientNumber', {
        clientNumber: `%${filters.client_number}%`,
      });
    }

    if (filters.search) {
      query.andWhere('(call.client_number ILIKE :search OR call.client_name ILIKE :search)', {
        search: `%${filters.search}%`,
      });
    }

    if (filters.from_date || filters.to_date) {
      if (filters.from_date && filters.to_date) {
        query.andWhere('call.created_at BETWEEN :fromDate AND :toDate', {
          fromDate: filters.from_date,
          toDate: filters.to_date,
        });
      } else if (filters.from_date) {
        query.andWhere('call.created_at >= :fromDate', { fromDate: filters.from_date });
      } else if (filters.to_date) {
        query.andWhere('call.created_at <= :toDate', { toDate: filters.to_date });
      }
    }

    query.leftJoinAndSelect('call.operator', 'operator');
    query.leftJoinAndSelect('call.events', 'events');

    const skip = filters.skip || 0;
    const take = filters.take || 50;

    query.orderBy('call.created_at', 'DESC').skip(skip).take(take);

    const [calls, total] = await query.getManyAndCount();

    return { calls, total };
  }

  async getOperatorStats(operatorId: string): Promise<{
    total_calls: number;
    completed_calls: number;
    failed_calls: number;
    total_duration_seconds: number;
    average_duration_seconds: number;
    incoming_calls: number;
    outgoing_calls: number;
  }> {
    const allCalls = await this.callsRepository.find({
      where: { operator_id: operatorId },
    });

    const completedCalls = allCalls.filter(c => c.status === CallStatus.COMPLETED || c.status === CallStatus.DISCONNECTED);
    const failedCalls = allCalls.filter(c => c.status === CallStatus.FAILED);
    const incomingCalls = allCalls.filter(c => c.direction === CallDirection.INBOUND);
    const outgoingCalls = allCalls.filter(c => c.direction === CallDirection.OUTBOUND);

    const totalDuration = completedCalls.reduce((sum, call) => sum + (call.duration_seconds || 0), 0);
    const averageDuration = completedCalls.length > 0 ? totalDuration / completedCalls.length : 0;

    return {
      total_calls: allCalls.length,
      completed_calls: completedCalls.length,
      failed_calls: failedCalls.length,
      total_duration_seconds: totalDuration,
      average_duration_seconds: Math.round(averageDuration),
      incoming_calls: incomingCalls.length,
      outgoing_calls: outgoingCalls.length,
    };
  }

  async recallNumber(operatorId: string, clientNumber: string, fromCallId?: string): Promise<Call> {
    const existingCall = await this.callsRepository.findOne({
      where: {
        operator_id: operatorId,
        client_number: clientNumber,
      },
      order: { created_at: 'DESC' },
    });

    const recallCount = existingCall ? (existingCall.recall_count || 0) + 1 : 1;

    const newCall = await this.createCall(operatorId, clientNumber);
    newCall.is_recalled = true;
    newCall.recalled_from_call_id = fromCallId || null;
    newCall.recall_count = recallCount;

    return await this.callsRepository.save(newCall);
  }

  async addCallEvent(callId: string, eventType: string, eventData?: Record<string, any>, details?: string): Promise<CallEvent> {
    try {
      const callEvent = this.callEventsRepository.create({
        call_id: callId,
        event_type: eventType,
        event_data: eventData || null,
        details: details || null,
      });

      return await this.callEventsRepository.save(callEvent);
    } catch (error) {
      throw new InternalServerErrorException('Failed to add call event');
    }
  }

  getAllCallsQuery(filters: CallFilterDto) {
    const query = this.callsRepository.createQueryBuilder('call');
    query.leftJoinAndSelect('call.operator', 'operator');

    if (filters.status) {
      query.andWhere('call.status = :status', { status: filters.status });
    }
    if (filters.direction) {
      query.andWhere('call.direction = :direction', { direction: filters.direction });
    }
    if (filters.client_number) {
      query.andWhere('call.client_number ILIKE :cn', { cn: `%${filters.client_number}%` });
    }
    if (filters.search) {
      query.andWhere('(call.client_number ILIKE :s OR call.client_name ILIKE :s)', { s: `%${filters.search}%` });
    }
    if (filters.from_date) {
      query.andWhere('call.created_at >= :from', { from: filters.from_date });
    }
    if (filters.to_date) {
      query.andWhere('call.created_at <= :to', { to: filters.to_date });
    }

    query.orderBy('call.created_at', 'DESC')
      .skip(filters.skip || 0)
      .take(filters.take || 100);

    return query;
  }

  async getCallHistory(operatorId: string, limit: number = 50): Promise<Call[]> {
    const where: any = {};
    if (operatorId) where.operator_id = operatorId;
    return this.callsRepository.find({
      where,
      order: { created_at: 'DESC' },
      take: limit,
      relations: ['operator'],
    });
  }

  async delete(id: string): Promise<void> {
    // Recording faylni ham o'chirish
    const call = await this.callsRepository.findOne({ where: { id } });
    if (!call) throw new NotFoundException(`Call with ID ${id} not found`);

    if (call.recording_filename) {
      const fs = require('fs');
      const path = require('path');
      const recPath = process.env.RECORDINGS_PATH || '/var/recordings';
      const filePath = path.join(recPath, call.recording_filename);
      try { fs.unlinkSync(filePath); } catch {}
    }

    await this.callsRepository.delete(id);
  }

  async bulkDelete(ids: string[]): Promise<{ deleted: number }> {
    if (!ids || ids.length === 0) {
      throw new BadRequestException('No call IDs provided');
    }

    const calls = await this.callsRepository.find({ where: { id: In(ids) } });

    // Clean up recording files
    const fs = require('fs');
    const path = require('path');
    const recPath = process.env.RECORDINGS_PATH || '/var/recordings';

    for (const call of calls) {
      if (call.recording_filename) {
        const filePath = path.join(recPath, call.recording_filename);
        try { fs.unlinkSync(filePath); } catch {}
      }
    }

    const result = await this.callsRepository.delete({ id: In(ids) });
    return { deleted: result.affected || 0 };
  }

  async clearOldCalls(olderThanDays?: number): Promise<{ deleted: number }> {
    const fs = require('fs');
    const path = require('path');
    const recPath = process.env.RECORDINGS_PATH || '/var/recordings';

    let calls: Call[];
    if (!olderThanDays || olderThanDays <= 0) {
      calls = await this.callsRepository.find();
    } else {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - olderThanDays);
      calls = await this.callsRepository.find({
        where: { created_at: LessThan(cutoffDate) },
      });
    }

    if (calls.length === 0) return { deleted: 0 };

    // Recording fayllarni o'chirish
    for (const call of calls) {
      if (call.recording_filename) {
        const filePath = path.join(recPath, call.recording_filename);
        try { fs.unlinkSync(filePath); } catch {}
      }
    }

    // Avval call_events ni o'chirish (foreign key), keyin calls
    const callIds = calls.map(c => c.id);
    await this.callEventsRepository
      .createQueryBuilder()
      .delete()
      .where('call_id IN (:...ids)', { ids: callIds })
      .execute();

    const result = await this.callsRepository
      .createQueryBuilder()
      .delete()
      .where('id IN (:...ids)', { ids: callIds })
      .execute();

    return { deleted: result.affected || 0 };
  }

  async getAllStats(): Promise<{
    total_calls: number;
    total_completed_calls: number;
    total_failed_calls: number;
    total_duration_seconds: number;
    average_call_duration: number;
    incoming_calls: number;
    outgoing_calls: number;
  }> {
    const allCalls = await this.callsRepository.find();

    const completedCalls = allCalls.filter(c => c.status === CallStatus.COMPLETED || c.status === CallStatus.DISCONNECTED);
    const failedCalls = allCalls.filter(c => c.status === CallStatus.FAILED);
    const incomingCalls = allCalls.filter(c => c.direction === CallDirection.INBOUND);
    const outgoingCalls = allCalls.filter(c => c.direction === CallDirection.OUTBOUND);

    const totalDuration = completedCalls.reduce((sum, call) => sum + (call.duration_seconds || 0), 0);
    const averageDuration = completedCalls.length > 0 ? totalDuration / completedCalls.length : 0;

    return {
      total_calls: allCalls.length,
      total_completed_calls: completedCalls.length,
      total_failed_calls: failedCalls.length,
      total_duration_seconds: totalDuration,
      average_call_duration: Math.round(averageDuration),
      incoming_calls: incomingCalls.length,
      outgoing_calls: outgoingCalls.length,
    };
  }
}
