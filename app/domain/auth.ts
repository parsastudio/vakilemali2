import { z } from 'zod';

export const LoginInputSchema = z.object({
  password: z
    .string()
    .min(1, 'لطفاً رمز عبور را وارد کنید.')
    .max(256, 'طول رمز عبور بیش از حد مجاز است.'),
  rememberMe: z.boolean().default(false),
});
export type LoginInput = z.infer<typeof LoginInputSchema>;

export const AuthRoleSchema = z.enum(['admin']);
export type AuthRole = z.infer<typeof AuthRoleSchema>;

export const SessionDtoSchema = z.object({
  authenticated: z.boolean(),
  role: AuthRoleSchema.nullable(),
});
export type SessionDto = z.infer<typeof SessionDtoSchema>;
