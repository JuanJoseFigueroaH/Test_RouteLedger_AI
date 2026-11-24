export const USER_REPOSITORY_PORT = Symbol('USER_REPOSITORY_PORT');

export interface MerchantPermission {
  id: string;
  name: string;
}

export interface UserWithPermissions {
  id: string;
  email: string;
  password: string;
  role: string;
  active: boolean;
  merchantIds: string[];
  merchants: MerchantPermission[];
}

export interface UserRepositoryPort {
  findByEmail(email: string): Promise<UserWithPermissions | null>;
  findById(id: string): Promise<UserWithPermissions | null>;
}
