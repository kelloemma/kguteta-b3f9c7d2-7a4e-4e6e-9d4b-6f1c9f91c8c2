import { Column, Entity, ManyToMany, PrimaryGeneratedColumn } from 'typeorm';
import { PermissionName } from '@stm/data';
import { Role } from './role.entity';

@Entity('permissions')
export class Permission {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ unique: true, type: 'varchar' })
  name!: PermissionName;

  @ManyToMany(() => Role, (role) => role.permissions)
  roles?: Role[];
}



