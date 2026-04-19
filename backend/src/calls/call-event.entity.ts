import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { Call } from './call.entity';

@Entity('call_events')
@Index(['call_id'])
@Index(['event_type'])
@Index(['created_at'])
export class CallEvent {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  call_id: string;

  @ManyToOne(() => Call, (call) => call.events, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'call_id' })
  call: Call;

  @Column({ type: 'varchar', length: 100 })
  event_type: string;

  @Column({ type: 'json', nullable: true })
  event_data: Record<string, any> | null;

  @Column({ type: 'text', nullable: true })
  details: string | null;

  @CreateDateColumn()
  created_at: Date;
}
