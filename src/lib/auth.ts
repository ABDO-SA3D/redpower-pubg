export interface AppUser {
  uid: string;
  displayName: string | null;
  email: string | null;
  emailVerified: boolean;
  role?: 'admin' | 'customer';
  provider: 'google' | 'firebase' | 'local' | 'admin';
}

export const BOOTSTRAPPED_ADMIN_EMAIL = 'saadabdo380@gmail.com';
export const ADMIN_EMAILS: readonly string[] = [BOOTSTRAPPED_ADMIN_EMAIL];

export function isAdminAppUser(user: Pick<AppUser, 'email' | 'emailVerified' | 'role'> | null): boolean {
  if (!user) return false;
  if (user.role === 'admin') return true;
  if (!user.email || !user.emailVerified) return false;
  return ADMIN_EMAILS.includes(user.email.toLowerCase());
}
