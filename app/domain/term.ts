import { z } from 'zod';
import { CtaConfigSchema } from '~/domain/cta';

export const TermPublicDtoSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().min(1),
  slug: z.string().min(1),
  parentId: z.number().int().positive().nullable(),
  ctaConfig: CtaConfigSchema.nullable().optional(),
});
export type TermPublicDto = z.infer<typeof TermPublicDtoSchema>;
