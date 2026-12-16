import { z } from 'zod';
import { normalizedInputSchema } from '~/domain/common';

export const ADMIN_HINT_COOKIE_NAME = 'vakilemali_admin_hint';

export const LoginInputSchema = z.object({
  password: normalizedInputSchema(
    z
      .string()
      .min(1, 'لطفاً رمز عبور را وارد کنید.')
      .max(256, 'طول رمز عبور بیش از حد مجاز است.'),
  ),
  rememberMe: z.boolean().default(false),
});
export type LoginInput = z.infer<typeof LoginInputSchema>;

export const SessionDtoSchema = z.object({
  authenticated: z.boolean(),
  role: z.enum(['admin']).nullable(),
});
export type SessionDto = z.infer<typeof SessionDtoSchema>;
