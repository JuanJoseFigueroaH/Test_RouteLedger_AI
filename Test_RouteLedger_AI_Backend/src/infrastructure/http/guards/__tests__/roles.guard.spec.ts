import { RolesGuard } from '../roles.guard';
import { Reflector } from '@nestjs/core';
import { ExecutionContext, ForbiddenException } from '@nestjs/common';

const mockReflector = () => ({
  getAllAndOverride: jest.fn(),
});

const mockExecutionContext = (user?: any): ExecutionContext =>
  ({
    getHandler: jest.fn(),
    getClass: jest.fn(),
    switchToHttp: () => ({
      getRequest: () => ({ user }),
    }),
  }) as unknown as ExecutionContext;

describe('RolesGuard', () => {
  let guard: RolesGuard;
  let reflector: jest.Mocked<Reflector>;

  beforeEach(() => {
    reflector = mockReflector() as any;
    guard = new RolesGuard(reflector);
  });

  it('should allow access when no @Roles() decorator is set', () => {
    reflector.getAllAndOverride.mockReturnValue(undefined);
    const ctx = mockExecutionContext({ userId: '1', role: 'operator', merchantIds: [] });

    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('should allow access when user has matching role', () => {
    reflector.getAllAndOverride.mockReturnValue(['admin']);
    const ctx = mockExecutionContext({
      userId: '1',
      role: 'admin',
      email: 'a@b.com',
      merchantIds: [],
    });

    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('should allow access when user role is in multiple required roles', () => {
    reflector.getAllAndOverride.mockReturnValue(['admin', 'operator']);
    const ctx = mockExecutionContext({
      userId: '1',
      role: 'operator',
      email: 'a@b.com',
      merchantIds: [],
    });

    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('should deny access when user role does not match', () => {
    reflector.getAllAndOverride.mockReturnValue(['admin']);
    const ctx = mockExecutionContext({
      userId: '1',
      role: 'operator',
      email: 'a@b.com',
      merchantIds: [],
    });

    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });

  it('should deny access when no user on request', () => {
    reflector.getAllAndOverride.mockReturnValue(['admin']);
    const ctx = mockExecutionContext(undefined);

    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });

  it('should include role name in denial message', () => {
    reflector.getAllAndOverride.mockReturnValue(['admin']);
    const ctx = mockExecutionContext({
      userId: '1',
      role: 'viewer',
      email: 'a@b.com',
      merchantIds: [],
    });

    try {
      guard.canActivate(ctx);
      fail('Should throw');
    } catch (err) {
      expect((err as ForbiddenException).message).toContain('viewer');
      expect((err as ForbiddenException).message).toContain('admin');
    }
  });
});
