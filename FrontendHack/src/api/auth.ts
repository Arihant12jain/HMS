import { api } from './client';
import type { AuthResponse, SigninRequest, SignupRequest } from '../types';

function assertAuth(data: unknown): AuthResponse {
  const d = data as Partial<AuthResponse> | null;
  if (!d || !d.jwt || !d.role || d.userId == null) {
    throw new Error('Unexpected response from the server.');
  }
  return { jwt: d.jwt, role: d.role, userId: Number(d.userId), message: d.message };
}

/** POST /auth/signup. Returns 400 with an empty body if the email is already registered. */
export async function signup(body: SignupRequest): Promise<AuthResponse> {
  const { data } = await api.post('/auth/signup', body);
  return assertAuth(data);
}

/** POST /auth/signin. Returns 401 on bad credentials. */
export async function signin(body: SigninRequest): Promise<AuthResponse> {
  const { data } = await api.post('/auth/signin', body);
  return assertAuth(data);
}
