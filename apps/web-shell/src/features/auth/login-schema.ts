import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().min(1, 'Enter your email').pipe(z.email('Enter a valid email')),
  password: z.string().min(1, 'Enter your password').max(72, 'Password is too long'),
});

export interface LoginState {
  // a message for the whole form, e.g. wrong password or too many attempts
  error?: string;
  fieldErrors?: { email?: string; password?: string };
  // typed email, so a failed attempt doesn't clear it
  email?: string;
}
