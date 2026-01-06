import { Column, Entity, ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Role } from './role.entity';
import { Organization } from './organization.entity';
import { Task } from './task.entity';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ unique: true })
  email!: string;

  @Column()
  passwordHash!: string;

  @ManyToOne(() => Role, (role) => role.users, { eager: true })
  role!: Role;

  @ManyToOne(() => Organization, (org) => org.users, { eager: true })
  organization!: Organization;

  @OneToMany(() => Task, (task) => task.owner)
  tasks?: Task[];
}



