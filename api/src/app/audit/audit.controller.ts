import { Controller, Get } from '@nestjs/common';
import { Permissions } from '@stm/auth';
import { PermissionName } from '@stm/data';
import { AuditService } from './audit.service';

@Controller()
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get('audit-log')
  @Permissions(PermissionName.AuditRead)
  getAuditLog() {
    return this.auditService.readLog();
  }
}



