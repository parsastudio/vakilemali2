import { z } from 'zod';
import { toEnglishDigits } from '~/core/normalize';

export const DeceasedGenderSchema = z.enum(['male', 'female']);
export type DeceasedGender = z.infer<typeof DeceasedGenderSchema>;

export const InheritanceClassSchema = z.enum([
  'class1',
  'class2',
  'class3',
  'spouse_only',
]);
export type InheritanceClass = z.infer<typeof InheritanceClassSchema>;

export const GrandchildBranchSchema = z.object({
  id: z.string().min(1),
  parentGender: z.enum(['son', 'daughter']),
  sons: z.number().int().min(0).max(20),
  daughters: z.number().int().min(0).max(20),
});
export type GrandchildBranch = z.infer<typeof GrandchildBranchSchema>;

export const SiblingChildBranchSchema = z.object({
  id: z.string().min(1),
  relation: z.enum(['full', 'paternal', 'maternal']),
  parentGender: z.enum(['male', 'female']),
  sons: z.number().int().min(0).max(20),
  daughters: z.number().int().min(0).max(20),
});
export type SiblingChildBranch = z.infer<typeof SiblingChildBranchSchema>;

export const Class3ChildBranchSchema = z.object({
  id: z.string().min(1),
  tier: z.enum(['paternal', 'maternal']),
  relation: z.enum(['full', 'paternal', 'maternal']),
  parentGender: z.enum(['male', 'female']),
  sons: z.number().int().min(0).max(20),
  daughters: z.number().int().min(0).max(20),
});
export type Class3ChildBranch = z.infer<typeof Class3ChildBranchSchema>;

export const MonetaryStringSchema = z.preprocess(
  (val) => {
    if (typeof val === 'number' && Number.isFinite(val) && val >= 0) {
      return String(Math.floor(val));
    }
    if (typeof val !== 'string') return '';
    return toEnglishDigits(val).replace(/[^\d]/g, '');
  },
  z.string().regex(/^\d{0,18}$/),
);

export const EstateInputSchema = z.object({
  enabled: z.boolean().default(false),
  movableToman: MonetaryStringSchema.default(''),
  immovableToman: MonetaryStringSchema.default(''),
  debtsToman: MonetaryStringSchema.default(''),
  willToman: MonetaryStringSchema.default(''),
  willApprovedByHeirs: z.boolean().default(false),
});
export type EstateInput = z.infer<typeof EstateInputSchema>;

export const InheritanceClass1InputSchema = z.object({
  fatherAlive: z.boolean().default(false),
  motherAlive: z.boolean().default(false),
  motherBlocked: z.boolean().default(false),
  sons: z.number().int().min(0).max(20).default(0),
  daughters: z.number().int().min(0).max(20).default(0),
  useGrandchildren: z.boolean().default(false),
  grandchildBranches: z.array(GrandchildBranchSchema).max(12).default([]),
});
export type InheritanceClass1Input = z.infer<typeof InheritanceClass1InputSchema>;

export const InheritanceClass2InputSchema = z.object({
  hasGrandparents: z.boolean().default(false),
  paternalGrandfathers: z.number().int().min(0).max(10).default(0),
  paternalGrandmothers: z.number().int().min(0).max(10).default(0),
  maternalGrandfathers: z.number().int().min(0).max(10).default(0),
  maternalGrandmothers: z.number().int().min(0).max(10).default(0),
  hasSiblings: z.boolean().default(false),
  fullBrothers: z.number().int().min(0).max(20).default(0),
  fullSisters: z.number().int().min(0).max(20).default(0),
  paternalBrothers: z.number().int().min(0).max(20).default(0),
  paternalSisters: z.number().int().min(0).max(20).default(0),
  maternalBrothers: z.number().int().min(0).max(20).default(0),
  maternalSisters: z.number().int().min(0).max(20).default(0),
  useSiblingChildren: z.boolean().default(false),
  siblingChildBranches: z.array(SiblingChildBranchSchema).max(12).default([]),
});
export type InheritanceClass2Input = z.infer<typeof InheritanceClass2InputSchema>;

export const InheritanceClass3InputSchema = z.object({
  hasPaternalUncles: z.boolean().default(false),
  paternalFullMales: z.number().int().min(0).max(20).default(0),
  paternalFullFemales: z.number().int().min(0).max(20).default(0),
  paternalAbiMales: z.number().int().min(0).max(20).default(0),
  paternalAbiFemales: z.number().int().min(0).max(20).default(0),
  paternalAmiMales: z.number().int().min(0).max(20).default(0),
  paternalAmiFemales: z.number().int().min(0).max(20).default(0),
  hasMaternalUncles: z.boolean().default(false),
  maternalFullMales: z.number().int().min(0).max(20).default(0),
  maternalFullFemales: z.number().int().min(0).max(20).default(0),
  maternalAbiMales: z.number().int().min(0).max(20).default(0),
  maternalAbiFemales: z.number().int().min(0).max(20).default(0),
  maternalAmiMales: z.number().int().min(0).max(20).default(0),
  maternalAmiFemales: z.number().int().min(0).max(20).default(0),
  article936FullMaleCousin: z.boolean().default(false),
  useChildren: z.boolean().default(false),
  childBranches: z.array(Class3ChildBranchSchema).max(12).default([]),
});
export type InheritanceClass3Input = z.infer<typeof InheritanceClass3InputSchema>;

export const InheritanceSpecialFlagsSchema = z.object({
  hasDispute: z.boolean().default(false),
  hasPregnancy: z.boolean().default(false),
  hasAbsentHeir: z.boolean().default(false),
});
export type InheritanceSpecialFlags = z.infer<typeof InheritanceSpecialFlagsSchema>;

export const InheritanceInputSchema = z.object({
  deceasedGender: DeceasedGenderSchema.default('male'),
  spouseCount: z.number().int().min(0).max(4).default(0),
  activeClass: InheritanceClassSchema.default('class1'),
  class1: InheritanceClass1InputSchema.default({}),
  class2: InheritanceClass2InputSchema.default({}),
  class3: InheritanceClass3InputSchema.default({}),
  estate: EstateInputSchema.default({}),
  flags: InheritanceSpecialFlagsSchema.default({}),
});
export type InheritanceInput = z.infer<typeof InheritanceInputSchema>;

export const SerializedFractionSchema = z.object({
  n: z.string(),
  d: z.string(),
});
export type SerializedFraction = z.infer<typeof SerializedFractionSchema>;

export const InheritanceHeirGroupSchema = z.enum([
  'spouse',
  'parent',
  'descendant',
  'sibling',
  'grandparent',
  'paternal_uncle',
  'maternal_uncle',
  'state',
]);
export type InheritanceHeirGroup = z.infer<typeof InheritanceHeirGroupSchema>;

export const InheritanceResultRowSchema = z.object({
  key: z.string(),
  label: z.string(),
  group: InheritanceHeirGroupSchema,
  count: z.number().int().positive(),
  totalShare: SerializedFractionSchema,
  perPersonShare: SerializedFractionSchema,
  percent: z.number(),
  perPersonPercent: z.number(),
  assetNote: z.string(),
  reason: z.string(),
  totalAmountToman: z.string().nullable(),
  perPersonAmountToman: z.string().nullable(),
  movableAmountToman: z.string().nullable(),
  immovableAmountToman: z.string().nullable(),
});
export type InheritanceResultRow = z.infer<typeof InheritanceResultRowSchema>;

export const InheritanceWarningSchema = z.object({
  id: z.string(),
  tone: z.enum(['info', 'warning']),
  message: z.string(),
});
export type InheritanceWarning = z.infer<typeof InheritanceWarningSchema>;

export const InheritanceEstateSummarySchema = z.object({
  grossToman: z.string(),
  movableToman: z.string(),
  immovableToman: z.string(),
  debtsToman: z.string(),
  effectiveWillToman: z.string(),
  maxAutoWillToman: z.string(),
  netToman: z.string(),
  hasImmovableForWife: z.boolean(),
});
export type InheritanceEstateSummary = z.infer<typeof InheritanceEstateSummarySchema>;

export const InheritanceResultSchema = z.object({
  status: z.enum(['ok', 'empty']),
  message: z.string().nullable(),
  activeClass: InheritanceClassSchema,
  rows: z.array(InheritanceResultRowSchema),
  totalCheck: SerializedFractionSchema,
  warnings: z.array(InheritanceWarningSchema),
  estateSummary: InheritanceEstateSummarySchema.nullable(),
  hasHighIntentFlag: z.boolean(),
  calloutTitle: z.string(),
  calloutDescription: z.string(),
  summaryText: z.string(),
});
export type InheritanceResult = z.infer<typeof InheritanceResultSchema>;
