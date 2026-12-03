export interface User {
  readonly id: string;
  email: string;
  displayName: string;
  passwordHash: string;
}
