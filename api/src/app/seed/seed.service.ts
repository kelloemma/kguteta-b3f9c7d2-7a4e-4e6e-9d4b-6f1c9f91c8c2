import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { Permission } from '../entities/permission.entity';
import { Role } from '../entities/role.entity';
import { Organization } from '../entities/organization.entity';
import { User } from '../entities/user.entity';
import { Task } from '../entities/task.entity';
import { PermissionName, RoleName, TaskStatus } from '@stm/data';

@Injectable()
export class SeedService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    @InjectRepository(Permission) private readonly permissionRepo: Repository<Permission>,
    @InjectRepository(Role) private readonly roleRepo: Repository<Role>,
    @InjectRepository(Organization) private readonly orgRepo: Repository<Organization>,
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    @InjectRepository(Task) private readonly taskRepo: Repository<Task>,
  ) {}

  async onApplicationBootstrap() {
    await this.seed();
  }

  private async seed() {
    const permissions = await this.seedPermissions();
    const roles = await this.seedRoles(permissions);
    const { parentOrg, childOrg } = await this.seedOrganizations();
    const users = await this.seedUsers(roles, parentOrg, childOrg);
    await this.seedTasks(users.owner, users.admin, parentOrg, childOrg);
    this.logger.log('Seed completed');
  }

  private async seedPermissions() {
    const all = Object.values(PermissionName);
    const existing = await this.permissionRepo.find({ where: { name: In(all) } });
    const existingNames = new Set(existing.map((p) => p.name));

    const toCreate = all.filter((name) => !existingNames.has(name));
    if (toCreate.length) {
      await this.permissionRepo.save(toCreate.map((name) => this.permissionRepo.create({ name })));
    }

    return this.permissionRepo.find({ where: { name: In(all) } });
  }

  private async seedRoles(permissions: Permission[]) {
    const permMap = new Map(permissions.map((p) => [p.name, p]));
    const ensureRole = async (name: RoleName, permNames: PermissionName[]) => {
      const found = await this.roleRepo.findOne({ where: { name } });
      const resolvedPerms = permNames.map((perm) => permMap.get(perm)).filter(Boolean) as Permission[];
      if (found) {
        found.permissions = resolvedPerms;
        return this.roleRepo.save(found);
      }
      return this.roleRepo.save(
        this.roleRepo.create({
          name,
          permissions: resolvedPerms,
        }),
      );
    };

    const owner = await ensureRole(RoleName.Owner, Object.values(PermissionName));
    const admin = await ensureRole(RoleName.Admin, [
      PermissionName.TaskCreate,
      PermissionName.TaskRead,
      PermissionName.TaskUpdate,
      PermissionName.TaskDelete,
      PermissionName.AuditRead,
    ]);
    const viewer = await ensureRole(RoleName.Viewer, [PermissionName.TaskRead]);
    return { owner, admin, viewer };
  }

  private async seedOrganizations() {
    let parentOrg = await this.orgRepo.findOne({ where: { name: 'Acme HQ' }, relations: ['children'] });
    if (!parentOrg) {
      parentOrg = await this.orgRepo.save(this.orgRepo.create({ name: 'Acme HQ' }));
    }

    let childOrg = await this.orgRepo.findOne({
      where: { name: 'Acme West' },
      relations: ['parent'],
    });
    if (!childOrg) {
      childOrg = await this.orgRepo.save(
        this.orgRepo.create({
          name: 'Acme West',
          parent: parentOrg,
        }),
      );
    }

    return { parentOrg, childOrg };
  }

  private async seedUsers(
    roles: { owner: Role; admin: Role; viewer: Role },
    parentOrg: Organization,
    childOrg: Organization,
  ) {
    const ensureUser = async (email: string, role: Role, org: Organization) => {
      let user = await this.userRepo.findOne({ where: { email }, relations: ['role', 'organization'] });
      if (!user) {
        const passwordHash = await bcrypt.hash('password', 10);
        user = this.userRepo.create({ email, passwordHash, role, organization: org });
      } else {
        user.role = role;
        user.organization = org;
      }
      return this.userRepo.save(user);
    };

    const owner = await ensureUser('owner@demo.com', roles.owner, parentOrg);
    const admin = await ensureUser('admin@demo.com', roles.admin, parentOrg);
    const viewer = await ensureUser('viewer@demo.com', roles.viewer, childOrg);
    return { owner, admin, viewer };
  }

  private async seedTasks(
    owner: User,
    admin: User,
    parentOrg: Organization,
    childOrg: Organization,
  ) {
    const existingCount = await this.taskRepo.count();
    if (existingCount > 0) return;

    const initialTasks = [
      this.taskRepo.create({
        title: 'Prepare security review',
        description: 'Gather RBAC requirements and audit checklist',
        category: 'Work',
        status: TaskStatus.InProgress,
        owner,
        organization: parentOrg,
        sortOrder: 0,
      }),
      this.taskRepo.create({
        title: 'Plan sprint backlog',
        description: 'Align tasks with Owner and Admin visibility',
        category: 'Work',
        status: TaskStatus.Todo,
        owner: admin,
        organization: parentOrg,
        sortOrder: 1,
      }),
      this.taskRepo.create({
        title: 'Personal errands',
        description: 'Example task scoped to child org',
        category: 'Personal',
        status: TaskStatus.Todo,
        owner,
        organization: childOrg,
        sortOrder: 0,
      }),
    ];

    await this.taskRepo.save(initialTasks);
  }
}



