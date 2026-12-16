export type UserRole = 'owner' | 'admin' | 'kasir' | 'washer' | 'customer';

export type AuthUser = {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  isActive: boolean;
};
