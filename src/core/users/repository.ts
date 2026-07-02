import type { User } from './user';

export type UserSortField = 'createdAt' | 'name' | 'email';

export type UserListParams = {
  sort: UserSortField;
  dir: 'asc' | 'desc';
  offset: number;
  limit: number;
};

export interface UserRepository {
  list(params: UserListParams): Promise<{ items: User[]; total: number }>;
  getById(id: string): Promise<User | null>;
  getByEmail(email: string): Promise<User | null>; // for CONFLICT + the auth bonus
  create(data: { email: string; name: string; passwordHash: string | null }): Promise<User>;
}
