import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable, tap } from 'rxjs';
import { AUDIT_ACTION_KEY, RequestUser } from '@stm/auth';
import { AuditService } from './audit.service';

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(private readonly auditService: AuditService, private readonly reflector: Reflector) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const action = this.reflector.getAllAndOverride<string>(AUDIT_ACTION_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!action) {
      return next.handle();
    }

    const request = context.switchToHttp().getRequest();
    const response = context.switchToHttp().getResponse();
    const user = request.user as RequestUser | undefined;
    const started = Date.now();

    return next.handle().pipe(
      tap(() => {
        this.auditService.log({
          action,
          method: request.method,
          path: request.url,
          status: response.statusCode,
          userId: user?.id ?? 'anonymous',
          role: user?.role,
          orgId: user?.organizationId,
          durationMs: Date.now() - started,
        });
      }),
    );
  }
}



