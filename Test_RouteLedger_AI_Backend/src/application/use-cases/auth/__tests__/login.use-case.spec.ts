import { LoginUseCase, InvalidCredentialsError } from '../login.use-case';
import {
  UserRepositoryPort,
  UserWithPermissions,
} from '../../../ports/outbound/user.repository.port';

const MERCHANT_ID_1 = '550e8400-e29b-41d4-a716-446655440000';
const MERCHANT_ID_2 = '550e8400-e29b-41d4-a716-446655440010';

const makeUser = (overrides: Partial<UserWithPermissions> = {}): UserWithPermissions => ({
  id: 'user-id-1',
  email: 'test@routeledger.com',
  password: 'hashed-password',
  role: 'operator',
  active: true,
  merchantIds: [MERCHANT_ID_1],
  merchants: [{ id: MERCHANT_ID_1, name: 'Tienda Tech' }],
  ...overrides,
});

describe('LoginUseCase', () => {
  let useCase: LoginUseCase;
  let userRepo: jest.Mocked<UserRepositoryPort>;
  let comparePassword: jest.Mock;

  beforeEach(() => {
    userRepo = {
      findByEmail: jest.fn(),
      findById: jest.fn(),
    };
    comparePassword = jest.fn();
    useCase = new LoginUseCase(userRepo, comparePassword);
  });

  describe('successful login', () => {
    it('should return user data on valid credentials', async () => {
      const user = makeUser();
      userRepo.findByEmail.mockResolvedValue(user);
      comparePassword.mockResolvedValue(true);

      const result = await useCase.execute({ email: 'test@routeledger.com', password: 'admin123' });

      expect(result.userId).toBe('user-id-1');
      expect(result.email).toBe('test@routeledger.com');
      expect(result.role).toBe('operator');
      expect(result.merchantIds).toEqual([MERCHANT_ID_1]);
    });

    it('should return admin user with multiple merchant permissions', async () => {
      const user = makeUser({
        id: 'admin-id',
        role: 'admin',
        merchantIds: [MERCHANT_ID_1, MERCHANT_ID_2],
      });
      userRepo.findByEmail.mockResolvedValue(user);
      comparePassword.mockResolvedValue(true);

      const result = await useCase.execute({
        email: 'admin@routeledger.com',
        password: 'admin123',
      });

      expect(result.role).toBe('admin');
      expect(result.merchantIds).toEqual([MERCHANT_ID_1, MERCHANT_ID_2]);
    });

    it('should call comparePassword with correct arguments', async () => {
      userRepo.findByEmail.mockResolvedValue(makeUser());
      comparePassword.mockResolvedValue(true);

      await useCase.execute({ email: 'test@routeledger.com', password: 'my-secret' });

      expect(comparePassword).toHaveBeenCalledWith('my-secret', 'hashed-password');
    });
  });

  describe('failed login', () => {
    it('should throw InvalidCredentialsError for unknown email', async () => {
      userRepo.findByEmail.mockResolvedValue(null);

      await expect(
        useCase.execute({ email: 'unknown@routeledger.com', password: 'pass' }),
      ).rejects.toThrow(InvalidCredentialsError);

      expect(comparePassword).not.toHaveBeenCalled();
    });

    it('should throw InvalidCredentialsError for wrong password', async () => {
      userRepo.findByEmail.mockResolvedValue(makeUser());
      comparePassword.mockResolvedValue(false);

      await expect(
        useCase.execute({ email: 'test@routeledger.com', password: 'wrong' }),
      ).rejects.toThrow(InvalidCredentialsError);
    });

    it('should throw InvalidCredentialsError for inactive user', async () => {
      userRepo.findByEmail.mockResolvedValue(makeUser({ active: false }));

      await expect(
        useCase.execute({ email: 'test@routeledger.com', password: 'admin123' }),
      ).rejects.toThrow(InvalidCredentialsError);

      expect(comparePassword).not.toHaveBeenCalled();
    });

    it('should use generic error message (prevent user enumeration)', async () => {
      userRepo.findByEmail.mockResolvedValue(null);

      try {
        await useCase.execute({ email: 'x@y.com', password: 'pass' });
        fail('Should have thrown');
      } catch (err) {
        expect((err as Error).message).toBe('Invalid email or password');
      }
    });
  });

  describe('merchant isolation', () => {
    it('operator scoped to merchant1 only gets merchant1 in result', async () => {
      const user = makeUser({ merchantIds: [MERCHANT_ID_1] });
      userRepo.findByEmail.mockResolvedValue(user);
      comparePassword.mockResolvedValue(true);

      const result = await useCase.execute({ email: 'test@routeledger.com', password: 'admin123' });

      expect(result.merchantIds).toEqual([MERCHANT_ID_1]);
      expect(result.merchantIds).not.toContain(MERCHANT_ID_2);
    });

    it('operator with no merchant permissions gets empty array', async () => {
      const user = makeUser({ merchantIds: [] });
      userRepo.findByEmail.mockResolvedValue(user);
      comparePassword.mockResolvedValue(true);

      const result = await useCase.execute({ email: 'test@routeledger.com', password: 'admin123' });

      expect(result.merchantIds).toEqual([]);
    });
  });
});
