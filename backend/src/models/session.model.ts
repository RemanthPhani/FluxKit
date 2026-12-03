export interface Session {
  readonly id: string;
  userId: string;
  createdAt: string;
  invalidatedAt?: string;
}
