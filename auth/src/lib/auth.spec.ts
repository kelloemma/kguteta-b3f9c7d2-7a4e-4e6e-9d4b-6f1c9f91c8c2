import { RolesPermissionsGuard, roleSatisfies } from './auth';
import { RoleName } from '@stm/data';

describe('auth', () => {
  it('should work', () => {
    expect(roleSatisfies(RoleName.Owner, RoleName.Viewer)).toBe(true);
  });

  it('guard allows if no metadata is set', () => {
    const guard = new RolesPermissionsGuard({ getAllAndOverride: () => undefined } as any);
    const canActivate = guard.canActivate({
      getHandler: () => ({}),
      getClass: () => ({}),
      switchToHttp: () => ({
        getRequest: () => ({ user: { role: RoleName.Owner } }),
      }),
    } as any);
    expect(canActivate).toBe(true);
  });
});
