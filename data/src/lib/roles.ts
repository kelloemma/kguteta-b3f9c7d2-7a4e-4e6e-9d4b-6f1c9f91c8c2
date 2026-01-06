export enum RoleName {
  Owner = 'owner',
  Admin = 'admin',
  Viewer = 'viewer',
}

export enum PermissionName {
  TaskCreate = 'task:create',
  TaskRead = 'task:read',
  TaskUpdate = 'task:update',
  TaskDelete = 'task:delete',
  AuditRead = 'audit:read',
}

export const ROLE_INHERITANCE: Record<RoleName, RoleName[]> = {
  [RoleName.Owner]: [RoleName.Admin, RoleName.Viewer],
  [RoleName.Admin]: [RoleName.Viewer],
  [RoleName.Viewer]: [],
};

const BASE_ROLE_PERMISSIONS: Record<RoleName, PermissionName[]> = {
  [RoleName.Owner]: [
    PermissionName.TaskCreate,
    PermissionName.TaskRead,
    PermissionName.TaskUpdate,
    PermissionName.TaskDelete,
    PermissionName.AuditRead,
  ],
  [RoleName.Admin]: [
    PermissionName.TaskCreate,
    PermissionName.TaskRead,
    PermissionName.TaskUpdate,
    PermissionName.TaskDelete,
    PermissionName.AuditRead,
  ],
  [RoleName.Viewer]: [PermissionName.TaskRead],
};

export function expandRolePermissions(role: RoleName): PermissionName[] {
  const visited = new Set<PermissionName>();
  const visitRole = (r: RoleName) => {
    for (const perm of BASE_ROLE_PERMISSIONS[r] ?? []) {
      visited.add(perm);
    }
    for (const inherited of ROLE_INHERITANCE[r] ?? []) {
      visitRole(inherited);
    }
  };
  visitRole(role);
  return Array.from(visited);
}

export function roleHasPermission(role: RoleName, permission: PermissionName): boolean {
  return expandRolePermissions(role).includes(permission);
}



