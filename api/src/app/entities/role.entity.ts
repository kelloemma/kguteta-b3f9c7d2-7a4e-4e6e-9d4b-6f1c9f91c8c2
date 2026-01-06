import { Column, Entity, JoinTable, ManyToMany, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Permission } from './permission.entity';
import { User } from './user.entity';
import { RoleName } from '@stm/data';

@Entity('roles')
export class Role {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ unique: true, type: 'varchar' })
  name!: RoleName;

  @ManyToMany(() => Permission, (permission) => permission.roles, { eager: true, cascade: true })
  @JoinTable()
  permissions!: Permission[];

  @OneToMany(() => User, (user) => user.role)
  users?: User[];
}



