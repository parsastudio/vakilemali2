import { z } from 'zod';

export const TermPublicDtoSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().min(1),
  slug: z.string().min(1),
  parentId: z.number().int().positive().nullable(),
});
export type TermPublicDto = z.infer<typeof TermPublicDtoSchema>;

export interface TermTreeNode extends TermPublicDto {
  depth: number;
  children: TermTreeNode[];
}
