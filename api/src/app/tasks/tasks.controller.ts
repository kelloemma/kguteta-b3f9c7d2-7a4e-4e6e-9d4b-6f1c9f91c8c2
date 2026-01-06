import { Body, Controller, Delete, Get, Param, Post, Put } from '@nestjs/common';
import { TasksService } from './tasks.service';
import { CreateTaskDto, UpdateTaskDto, PermissionName } from '@stm/data';
import { AuditAction, CurrentUser, Permissions, RequestUser } from '@stm/auth';

@Controller('tasks')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Post()
  @Permissions(PermissionName.TaskCreate)
  @AuditAction('task:create')
  create(@CurrentUser() user: RequestUser, @Body() dto: CreateTaskDto) {
    return this.tasksService.create(user, dto);
  }

  @Get()
  @Permissions(PermissionName.TaskRead)
  list(@CurrentUser() user: RequestUser) {
    return this.tasksService.findAll(user);
  }

  @Put(':id')
  @Permissions(PermissionName.TaskUpdate)
  @AuditAction('task:update')
  update(@Param('id') id: string, @CurrentUser() user: RequestUser, @Body() dto: UpdateTaskDto) {
    return this.tasksService.update(id, user, dto);
  }

  @Delete(':id')
  @Permissions(PermissionName.TaskDelete)
  @AuditAction('task:delete')
  remove(@Param('id') id: string, @CurrentUser() user: RequestUser) {
    return this.tasksService.remove(id, user);
  }
}



