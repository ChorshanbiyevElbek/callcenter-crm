import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  OneToMany,
  Index,
} from 'typeorm';
import { User } from '../users/user.entity';
import { CallEvent } from './call-event.entity';

export enum CallStatus {
  INITIATED = 'initiated',
  RINGING = 'ringing',
  CONNECTED = 'connected',
  DISCONNECTED = 'disconnected',
  FAILED = 'failed',
  COMPLETED = 'completed',
}

export enum CallDirection {
  INBOUND = 'inbound',
  OUTBOUND = 'outbound',
}

@Entity('calls')
@Index(['operator_id'])
@Index(['status'])
@Index(['created_at'])
@Index(['direction'])
@Index(['asterisk_uniqueid'])
export class Call {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid', nullable: true })
  operator_id: string;

  @ManyToOne(() => User, { eager: true, onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'operator_id' })
  operator: User | null;

  @Column({ type: 'varchar', length: 50 })
  client_number: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  client_name: string;

  @Column({
    type: 'enum',
    enum: CallDirection,
    default: CallDirection.OUTBOUND,
  })
  direction: CallDirection;

  @Column({
    type: 'enum',
    enum: CallStatus,
    default: CallStatus.INITIATED,
  })
  status: CallStatus;

  @Column({ type: 'varchar', length: 100, nullable: true })
  asterisk_uniqueid: string | null;

  @Column({ type: 'int', nullable: true })
  duration_seconds: number | null;

  @Column({ type: 'timestamp', nullable: true })
  started_at: Date | null;

  @Column({ type: 'timestamp', nullable: true })
  ended_at: Date | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  recording_filename: string | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  recording_path: string | null;

  @Column({ type: 'int', nullable: true })
  recording_size_bytes: number | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column({ type: 'boolean', default: false })
  is_recalled: boolean;

  @Column({ type: 'uuid', nullable: true })
  recalled_from_call_id: string | null;

  @Column({ type: 'int', nullable: true })
  recall_count: number;

  @Column({ type: 'varchar', length: 500, nullable: true })
  call_result: string | null;

  @Column({ type: 'boolean', default: false })
  is_recording: boolean;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;

  @OneToMany(() => CallEvent, (event) => event.call, { cascade: true })
  events: CallEvent[];
}
