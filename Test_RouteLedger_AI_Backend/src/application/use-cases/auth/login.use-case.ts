import { UserRepositoryPort } from '../../ports/outbound/user.repository.port';

export interface LoginInput {
  email: string;
  password: string;
}

export interface LoginOutput {
  userId: string;
  email: string;
  role: string;
  merchantIds: string[];
  merchants: { id: string; name: string }[];
}

export class LoginUseCase {
  constructor(
    private readonly userRepo: UserRepositoryPort,
    private readonly comparePassword: (plain: string, hash: string) => Promise<boolean>,
  ) {}

  async execute(input: LoginInput): Promise<LoginOutput> {
    const user = await this.userRepo.findByEmail(input.email);

    if (!user) {
      throw new InvalidCredentialsError();
    }

    if (!user.active) {
      throw new InvalidCredentialsError();
    }

    const passwordValid = await this.comparePassword(input.password, user.password);
    if (!passwordValid) {
      throw new InvalidCredentialsError();
    }

    return {
      userId: user.id,
      email: user.email,
      role: user.role,
      merchantIds: user.merchantIds,
      merchants: user.merchants,
    };
  }
}

export class InvalidCredentialsError extends Error {
  constructor() {
    super('Invalid email or password');
    this.name = 'InvalidCredentialsError';
  }
}
