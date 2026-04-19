import { Injectable, OnModuleInit, OnModuleDestroy, Logger, Inject, forwardRef } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
const AsteriskManager = require('asterisk-manager');
import { Call, CallStatus } from '../calls/call.entity';
import { CallEvent } from '../calls/call-event.entity';
import { CallsService } from '../calls/calls.service';

@Injectable()
export class AsteriskService implements OnModuleInit, OnModuleDestroy {
  private ami: any;
  private isConnected: boolean = false;
  private reconnectAttempts: number = 0;
  private maxReconnectAttempts: number = 10;
  private reconnectDelay: number = 5000;
  private readonly logger = new Logger(AsteriskService.name);

  @InjectRepository(Call)
  private callsRepository: Repository<Call>;

  @InjectRepository(CallEvent)
  private callEventsRepository: Repository<CallEvent>;

  constructor(
    @Inject(forwardRef(() => CallsService))
    private callsService: CallsService,
  ) {}

  async onModuleInit(): Promise<void> {
    try {
      await this.connect();
    } catch (error) {
      this.logger.error('Failed to initialize Asterisk connection:', error);
      this.scheduleReconnect();
    }
  }

  async onModuleDestroy(): Promise<void> {
    try {
      if (this.ami && this.isConnected) {
        this.ami.disconnect();
        this.isConnected = false;
      }
    } catch (error) {
      this.logger.error('Error disconnecting from Asterisk:', error);
    }
  }

  async connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      const amiConfig = {
        host: process.env.ASTERISK_HOST || 'localhost',
        port: parseInt(process.env.ASTERISK_PORT || '5038', 10),
        username: process.env.ASTERISK_USERNAME || 'admin',
        password: process.env.ASTERISK_PASSWORD || 'admin',
      };

      this.ami = new AsteriskManager(
        amiConfig.port,
        amiConfig.host,
        amiConfig.username,
        amiConfig.password,
        true,
      );

      this.ami.on('connect', () => {
        this.logger.log('Connected to Asterisk AMI');
        this.isConnected = true;
        this.reconnectAttempts = 0;
        resolve();
      });

      this.ami.on('error', (error: any) => {
        this.logger.error('Asterisk AMI error:', error);
        if (!this.isConnected) {
          reject(error);
        }
        this.scheduleReconnect();
      });

      this.ami.on('close', () => {
        this.logger.warn('Asterisk AMI connection closed');
        this.isConnected = false;
        this.scheduleReconnect();
      });

      this.setupEventListeners();
    });
  }

  private setupEventListeners(): void {
    this.ami.on('eventNewchannel', (event: any) => {
      this.handleNewChannel(event);
    });

    this.ami.on('eventDial', (event: any) => {
      this.handleDial(event);
    });

    this.ami.on('eventBridge', (event: any) => {
      this.handleBridge(event);
    });

    this.ami.on('eventHangup', (event: any) => {
      this.handleHangup(event);
    });

    this.ami.on('eventVarset', (event: any) => {
      this.handleVarSet(event);
    });

    this.ami.on('eventMixMonitorStart', (event: any) => {
      this.handleMixMonitorStart(event);
    });

    this.ami.on('eventOriginateResponse', (event: any) => {
      this.handleOriginateResponse(event);
    });
  }

  private scheduleReconnect(): void {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      const delay = this.reconnectDelay * this.reconnectAttempts;
      this.logger.log(`Scheduling reconnect in ${delay}ms (attempt ${this.reconnectAttempts})`);

      setTimeout(() => {
        this.connect().catch((error) => {
          this.logger.error('Reconnect failed:', error);
        });
      }, delay);
    } else {
      this.logger.error('Max reconnect attempts reached');
    }
  }

  async originate(extension: string, clientNumber: string, callerId: string): Promise<any> {
    if (!this.isConnected) {
      throw new Error('Asterisk AMI is not connected');
    }

    return new Promise((resolve, reject) => {
      const action = {
        Action: 'Originate',
        Channel: `PJSIP/${extension}`,
        Context: 'from-crm',
        Exten: clientNumber,
        Priority: 1,
        CallerID: `<${extension}>`,
        Timeout: 30000,
        Async: 'true',
        Variable: `OPERATOR=${extension},CALLID=${clientNumber}`,
      };

      this.ami.action(action, (error: any, response: any) => {
        if (error) {
          this.logger.error('Originate action failed:', error);
          reject(error);
        } else {
          this.logger.log('Originate action sent:', response);
          resolve(response);
        }
      });
    });
  }

  private async handleOriginateResponse(event: any): Promise<void> {
    this.logger.debug('OriginateResponse event:', event);
  }

  private async handleNewChannel(event: any): Promise<void> {
    this.logger.debug('NewChannel event:', event);

    const uniqueId = event.Uniqueid;
    const channelName = event.Channel;
    const callerId = event.CallerIDNum || '';
    const channelState = event.ChannelState;

    try {
      const existingCall = await this.callsService.findByAsteriskUniqueId(uniqueId);

      if (!existingCall) {
        this.logger.log(`No existing call found for uniqueId: ${uniqueId}`);
      } else {
        await this.callEventsRepository.save({
          call_id: existingCall.id,
          event_type: 'NEWCHANNEL',
          event_data: {
            channelName,
            callerId,
            channelState,
          },
          details: `New channel: ${channelName}`,
        } as any);
      }
    } catch (error) {
      this.logger.error('Error handling NewChannel event:', error);
    }
  }

  private async handleDial(event: any): Promise<void> {
    this.logger.debug('Dial event:', event);

    const uniqueId = event.Uniqueid;

    try {
      const call = await this.callsService.findByAsteriskUniqueId(uniqueId);

      if (call) {
        await this.callsService.updateStatus(call.id, CallStatus.RINGING);

        await this.callEventsRepository.save({
          call_id: call.id,
          event_type: 'DIAL',
          event_data: {
            dialstring: event.Dialstring,
            dialstatus: event.DialStatus,
          },
          details: `Dialing ${event.Dialstring}`,
        } as any);
      }
    } catch (error) {
      this.logger.error('Error handling Dial event:', error);
    }
  }

  private async handleBridge(event: any): Promise<void> {
    this.logger.debug('Bridge event:', event);

    const uniqueId1 = event.Uniqueid1;
    const uniqueId2 = event.Uniqueid2;

    try {
      const call = await this.callsService.findByAsteriskUniqueId(uniqueId1);

      if (call) {
        await this.callsService.updateStatus(call.id, CallStatus.CONNECTED);

        await this.callEventsRepository.save({
          call_id: call.id,
          event_type: 'BRIDGE',
          event_data: {
            uniqueId2,
            bridgeState: event.BridgeState,
          },
          details: `Bridge established with ${uniqueId2}`,
        } as any);
      }
    } catch (error) {
      this.logger.error('Error handling Bridge event:', error);
    }
  }

  private async handleHangup(event: any): Promise<void> {
    this.logger.debug('Hangup event:', event);

    const uniqueId = event.Uniqueid;
    const cause = event.Cause;
    const causeTxt = event.Cause_txt;

    try {
      const call = await this.callsService.findByAsteriskUniqueId(uniqueId);

      if (call) {
        const newStatus = cause === '0' || cause === '16' ? CallStatus.COMPLETED : CallStatus.DISCONNECTED;

        await this.callsService.updateStatus(call.id, newStatus);

        await this.callEventsRepository.save({
          call_id: call.id,
          event_type: 'HANGUP',
          event_data: {
            cause,
            causeTxt,
          },
          details: `Hangup: ${causeTxt}`,
        } as any);
      }
    } catch (error) {
      this.logger.error('Error handling Hangup event:', error);
    }
  }

  private async handleVarSet(event: any): Promise<void> {
    this.logger.debug('VarSet event:', event);

    const uniqueId = event.Uniqueid;
    const variable = event.Variable;
    const value = event.Value;

    try {
      const call = await this.callsService.findByAsteriskUniqueId(uniqueId);

      if (call) {
        if (variable === 'CALLID') {
          await this.callEventsRepository.save({
            call_id: call.id,
            event_type: 'VARSET',
            event_data: {
              variable,
              value,
            },
            details: `Variable set: ${variable}=${value}`,
          } as any);
        }
      }
    } catch (error) {
      this.logger.error('Error handling VarSet event:', error);
    }
  }

  private async handleMixMonitorStart(event: any): Promise<void> {
    this.logger.debug('MixMonitor event:', event);

    const uniqueId = event.Uniqueid;
    const filename = event.Filename;

    try {
      const call = await this.callsService.findByAsteriskUniqueId(uniqueId);

      if (call && filename) {
        const recordingPath = filename;
        const recordingFilename = filename.split('/').pop() || filename;

        await this.callsService.updateRecording(
          call.id,
          recordingFilename,
          recordingPath,
        );

        await this.callEventsRepository.save({
          call_id: call.id,
          event_type: 'MIXMONITOR_START',
          event_data: {
            filename,
          },
          details: `Recording started: ${filename}`,
        } as any);
      }
    } catch (error) {
      this.logger.error('Error handling MixMonitor event:', error);
    }
  }

  isAmiConnected(): boolean {
    return this.isConnected;
  }

  async reloadPjsip(): Promise<void> {
    if (!this.isConnected) {
      this.logger.warn('AMI not connected, cannot reload');
      return;
    }
    try {
      // AMI Reload action ishlatamiz (Command emas)
      await new Promise<void>((resolve) => {
        this.ami.action({
          Action: 'Reload',
          Module: 'res_pjsip.so',
        }, () => resolve());
      });
      await new Promise<void>((resolve) => {
        this.ami.action({
          Action: 'Reload',
          Module: 'pbx_config.so',
        }, () => resolve());
      });
      this.logger.log('Asterisk PJSIP + Dialplan reloaded via AMI');
    } catch (error) {
      this.logger.error('Asterisk reload failed:', error);
    }
  }

  async getAsteriskVersion(): Promise<string> {
    if (!this.isConnected) return 'Not Connected';
    return new Promise((resolve, reject) => {
      this.ami.action({ Action: 'Command', Command: 'core show version' }, (error: any, response: any) => {
        if (error) reject(error);
        else resolve(response.data || 'Unknown');
      });
    });
  }

  async getChannels(): Promise<any[]> {
    if (!this.isConnected) return [];
    return new Promise((resolve, reject) => {
      this.ami.action({ Action: 'CoreShowChannels' }, (error: any, response: any) => {
        if (error) reject(error);
        else resolve(response.channels || []);
      });
    });
  }
}
