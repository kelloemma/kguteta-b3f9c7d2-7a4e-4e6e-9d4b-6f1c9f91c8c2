import { CanActivate, ExecutionContext, Injectable, SetMetadata, createParamDecorator } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Reflector } from '@nestjs/core';
import { PermissionName, RoleName, ROLE_INHERITANCE, roleHasPermission } from '@stm/data';

export interface RequestUser {
  id: string;
  email: string;
  role: RoleName;
  organizationId: string;
}

export const ROLES_KEY = 'roles';
export const PERMISSIONS_KEY = 'permissions';
export const ORG_SCOPED_KEY = 'org_scoped';
export const AUDIT_ACTION_KEY = 'audit_action';
export const PUBLIC_KEY = 'is_public';

export const Roles = (...roles: RoleName[]) => SetMetadata(ROLES_KEY, roles);
export const Permissions = (...permissions: PermissionName[]) =>
  SetMetadata(PERMISSIONS_KEY, permissions);
export const OrgScoped = () => SetMetadata(ORG_SCOPED_KEY, true);
export const AuditAction = (action: string) => SetMetadata(AUDIT_ACTION_KEY, action);
export const Public = () => SetMetadata(PUBLIC_KEY, true);

export const CurrentUser = createParamDecorator((data: unknown, ctx: ExecutionContext): RequestUser => {
  const request = ctx.switchToHttp().getRequest();
  return request.user as RequestUser;
});

export function roleSatisfies(userRole: RoleName, requiredRole: RoleName): boolean {
  if (userRole === requiredRole) return true;
  const inherited = ROLE_INHERITANCE[userRole] ?? [];
  return inherited.some((r) => roleSatisfies(r, requiredRole));
}

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private readonly reflector: Reflector) {
    super();
  }

  override canActivate(context: ExecutionContext): boolean | Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }
    return super.canActivate(context) as boolean;
  }
}

@Injectable()
export class RolesPermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const requiredRoles = this.reflector.getAllAndOverride<RoleName[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    const requiredPermissions = this.reflector.getAllAndOverride<PermissionName[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    const request = context.switchToHttp().getRequest();
    const user = request.user as RequestUser | undefined;

    if (!requiredRoles?.length && !requiredPermissions?.length) {
      return true;
    }

    if (!user) return false;

    if (requiredRoles?.length) {
      const ok = requiredRoles.some((role) => roleSatisfies(user.role, role));
      if (!ok) return false;
    }

    if (requiredPermissions?.length) {
      const ok = requiredPermissions.every((perm) => roleHasPermission(user.role, perm));
      if (!ok) return false;
    }

    return true;
  }
}
