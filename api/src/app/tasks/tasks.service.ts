import {
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { CreateTaskDto, UpdateTaskDto, TaskStatus, PermissionName, roleHasPermission } from '@stm/data';
import { RequestUser } from '@stm/auth';
import { Task } from '../entities/task.entity';
import { User } from '../entities/user.entity';
import { Organization } from '../entities/organization.entity';

@Injectable()
export class TasksService {
  constructor(
    @InjectRepository(Task) private readonly tasksRepo: Repository<Task>,
    @InjectRepository(User) private readonly usersRepo: Repository<User>,
    @InjectRepository(Organization) private readonly orgRepo: Repository<Organization>,
  ) {}

  private async loadUser(user: RequestUser): Promise<User> {
    const entity = await this.usersRepo.findOne({
      where: { id: user.id },
      relations: ['organization', 'role', 'role.permissions'],
    });
    if (!entity) {
      throw new UnauthorizedException();
    }
    return entity;
  }

  private async accessibleOrgIds(user: User): Promise<string[]> {
    const org = await this.orgRepo.findOne({
      where: { id: user.organization.id },
      relations: ['children'],
    });
    const ids = new Set<string>();
    if (org) {
      ids.add(org.id);
      for (const child of org.children ?? []) {
        ids.add(child.id);
      }
    }
    return Array.from(ids);
  }

  private async ensureTaskAccessible(user: User, task: Task, permission: PermissionName) {
    const orgIds = await this.accessibleOrgIds(user);
    if (!orgIds.includes(task.organization.id)) {
      throw new ForbiddenException('Task outside organization scope');
    }
    if (!roleHasPermission(user.role.name, PermissionName.TaskRead)) {
      throw new ForbiddenException('Insufficient permission');
    }
    if (
      (permission === PermissionName.TaskUpdate || permission === PermissionName.TaskDelete) &&
      !roleHasPermission(user.role.name, permission) &&
      task.owner.id !== user.id
    ) {
      throw new ForbiddenException('Insufficient permission');
    }
  }

  private async nextSortOrder(orgId: string, status: TaskStatus): Promise<number> {
    const count = await this.tasksRepo.count({
      where: { organization: { id: orgId }, status },
    });
    return count;
  }

  async create(userSummary: RequestUser, dto: CreateTaskDto) {
    const user = await this.loadUser(userSummary);
    if (!roleHasPermission(user.role.name, PermissionName.TaskCreate)) {
      throw new ForbiddenException('Insufficient permission');
    }

    const status = dto.status ?? TaskStatus.Todo;
    const sortOrder = await this.nextSortOrder(user.organization.id, status);

    const task = this.tasksRepo.create({
      ...dto,
      status,
      sortOrder,
      owner: user,
      organization: user.organization,
    });
    return this.tasksRepo.save(task);
  }

  async findAll(userSummary: RequestUser) {
    const user = await this.loadUser(userSummary);
    if (!roleHasPermission(user.role.name, PermissionName.TaskRead)) {
      throw new ForbiddenException('Insufficient permission');
    }
    const orgIds = await this.accessibleOrgIds(user);
    return this.tasksRepo.find({
      where: { organization: { id: In(orgIds) } },
      order: { status: 'ASC', sortOrder: 'ASC', createdAt: 'DESC' },
    });
  }

  async update(id: string, userSummary: RequestUser, dto: UpdateTaskDto) {
    const user = await this.loadUser(userSummary);
    const task = await this.tasksRepo.findOne({
      where: { id },
      relations: ['organization', 'owner'],
    });
    if (!task) throw new NotFoundException('Task not found');
    await this.ensureTaskAccessible(user, task, PermissionName.TaskUpdate);

    if (dto.status && dto.status !== task.status) {
      task.status = dto.status;
      task.sortOrder = await this.nextSortOrder(task.organization.id, dto.status);
    }

    task.title = dto.title ?? task.title;
    task.description = dto.description ?? task.description;
    task.category = dto.category ?? task.category;

    return this.tasksRepo.save(task);
  }

  async remove(id: string, userSummary: RequestUser) {
    const user = await this.loadUser(userSummary);
    const task = await this.tasksRepo.findOne({
      where: { id },
      relations: ['organization', 'owner'],
    });
    if (!task) throw new NotFoundException('Task not found');
    await this.ensureTaskAccessible(user, task, PermissionName.TaskDelete);
    await this.tasksRepo.remove(task);
    return { deleted: true };
  }
}

