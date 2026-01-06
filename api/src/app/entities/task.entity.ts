import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { TaskStatus } from '@stm/data';
import { User } from './user.entity';
import { Organization } from './organization.entity';

@Entity('tasks')
export class Task {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  title!: string;

  @Column({ type: 'text', nullable: true })
  description?: string | null;

  @Column({ type: 'varchar', default: TaskStatus.Todo })
  status: TaskStatus = TaskStatus.Todo;

  @Column({ type: 'varchar', nullable: true })
  category?: string | null;

  @Column({ type: 'int', default: 0 })
  sortOrder!: number;

  @ManyToOne(() => User, (user) => user.tasks, { eager: true })
  owner!: User;

  @ManyToOne(() => Organization, (org) => org.tasks, { eager: true })
  organization!: Organization;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}



