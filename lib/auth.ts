// Local auth adapter. RoutePilot is local-first by design (Build Bible
// Chapter 04 §1), so a driver can sign up, sign in and work a full day with
// zero backend. This module owns the *shape* of a session; swapping it for
// real Supabase auth (email/password + Google + Apple, per Chapter 04 §2)
// later only means rewriting the three functions below — nothing that calls
// them needs to change.

export interface AuthSession {
  userId: string;
  email: string;
  name?: string;
}

export interface AuthResult {
  ok: boolean;
  session?: AuthSession;
  error?: string;
}

function fakeUserId(email: string) {
  return `local_${email.toLowerCase().trim()}`;
}

export async function signIn(email: string, password: string): Promise<AuthResult> {
  if (!email.includes('@')) return { ok: false, error: 'Enter a valid email address.' };
  if (password.length < 4) return { ok: false, error: 'Enter your password.' };
  return { ok: true, session: { userId: fakeUserId(email), email } };
}

export async function signUp(name: string, email: string, password: string): Promise<AuthResult> {
  if (!name.trim()) return { ok: false, error: 'Enter your name.' };
  if (!email.includes('@')) return { ok: false, error: 'Enter a valid email address.' };
  if (password.length < 6) return { ok: false, error: 'Use at least 6 characters.' };
  return { ok: true, session: { userId: fakeUserId(email), email, name } };
}

export async function requestPasswordReset(email: string): Promise<AuthResult> {
  if (!email.includes('@')) return { ok: false, error: 'Enter a valid email address.' };
  return { ok: true };
}
