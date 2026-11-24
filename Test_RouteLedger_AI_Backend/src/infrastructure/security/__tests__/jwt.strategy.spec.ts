import { JwtStrategy, JwtPayload } from '../jwt.strategy';
import { UnauthorizedException } from '@nestjs/common';

describe('JwtStrategy', () => {
  let strategy: JwtStrategy;

  beforeEach(() => {
    process.env.JWT_SECRET = 'test-secret';
    strategy = new JwtStrategy();
  });

  it('should return AuthenticatedUser from valid payload', () => {
    const payload: JwtPayload = {
      sub: 'user-123',
      email: 'admin@routeledger.com',
      role: 'admin',
      merchantIds: ['m1', 'm2'],
    };

    const result = strategy.validate(payload);

    expect(result).toEqual({
      userId: 'user-123',
      email: 'admin@routeledger.com',
      role: 'admin',
      merchantIds: ['m1', 'm2'],
    });
  });

  it('should default merchantIds to empty array if missing', () => {
    const payload = {
      sub: 'user-123',
      email: 'op@routeledger.com',
      role: 'operator',
    } as JwtPayload;

    const result = strategy.validate(payload);
    expect(result.merchantIds).toEqual([]);
  });

  it('should throw UnauthorizedException for payload without sub', () => {
    const payload = { sub: '', email: 'x@y.com', role: 'admin', merchantIds: [] };
    expect(() => strategy.validate(payload)).toThrow(UnauthorizedException);
  });

  it('should throw UnauthorizedException for payload without email', () => {
    const payload = { sub: 'u1', email: '', role: 'admin', merchantIds: [] };
    expect(() => strategy.validate(payload)).toThrow(UnauthorizedException);
  });

  it('should throw UnauthorizedException for payload without role', () => {
    const payload = { sub: 'u1', email: 'x@y.com', role: '', merchantIds: [] };
    expect(() => strategy.validate(payload)).toThrow(UnauthorizedException);
  });
});
