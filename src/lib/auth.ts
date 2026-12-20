export interface AppUser {
  uid: string;
  displayName: string | null;
  email: string | null;
  emailVerified: boolean;
  role?: 'admin' | 'customer';
  provider: 'google' | 'firebase' | 'local' | 'admin';
}
