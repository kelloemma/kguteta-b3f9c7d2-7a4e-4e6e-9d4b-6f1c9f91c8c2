import { RoleName, expandRolePermissions, PermissionName } from './roles';

describe('roles', () => {
  it('expands permissions for owner', () => {
    const perms = expandRolePermissions(RoleName.Owner);
    expect(perms).toContain(PermissionName.TaskCreate);
    expect(perms).toContain(PermissionName.TaskRead);
  });
});
