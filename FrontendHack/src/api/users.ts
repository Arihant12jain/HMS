import { api, sanitizeUser } from './client';
import type { User } from '../types';

/** GET /api/users/profile. Returns the current user (backend responds 202). */
export async function getProfile(): Promise<User | null> {
  const { data } = await api.get('/api/users/profile');
  return data && typeof data === 'object' ? sanitizeUser(data as User) : null;
}

/** GET /api/users/profile/{id} */
export async function getUserById(id: number): Promise<User | null> {
  const { data } = await api.get(`/api/users/profile/${id}`);
  return data && typeof data === 'object' ? sanitizeUser(data as User) : null;
}
