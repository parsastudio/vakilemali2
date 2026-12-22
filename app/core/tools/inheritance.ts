import { toPersianDigits } from '~/core/normalize';
import {
  addR,
  cmpR,
  divR,
  formatBigIntGroupedFa,
  formatSerializedFractionFa,
  isPositiveR,
  makeRational,
  mulBigIntByRationalRounded,
  mulR,
  ONE,
  rationalToPercent,
  serializeR,
  subR,
  sumR,
  ZERO,
  type Rational,
} from '~/core/tools/inheritanceFraction';
import type {
  Class3ChildBranch,
  GrandchildBranch,
  InheritanceEstateSummary,
  InheritanceHeirGroup,
  InheritanceInput,
  InheritanceResult,
  InheritanceResultRow,
  InheritanceWarning,
  SiblingChildBranch,
} from '~/domain/tools/inheritance';

interface RawAllocation {
  key: string;
  label: string;
  group: InheritanceHeirGroup;
  count: number;
  totalShare: Rational;
  reason: string;
  isWife?: boolean;
  isState?: boolean;
}

function parseBigIntSafe(raw: string): bigint {
  const clean = raw.replace(/[^\d]/g, '');
  if (!clean) return 0n;
  try {
    return BigInt(clean);
  } catch {
    return 0n;
  }
}

function getSpouseCount(input: InheritanceInput): number {
  return input.deceasedGender === 'female'
    ? Math.min(1, Math.max(0, input.spouseCount))
    : Math.min(4, Math.max(0, input.spouseCount));
}

function getSpouseFixedShare(input: InheritanceInput, hasDescendant: boolean): Rational {
  if (getSpouseCount(input) === 0) return ZERO;
  if (input.deceasedGender === 'female') {
    return hasDescendant ? makeRational(1, 4) : makeRational(1, 2);
  }
  return hasDescendant ? makeRational(1, 8) : makeRational(1, 4);
}

function buildSpouseAllocation(
  input: InheritanceInput,
  totalShare: Rational,
  reason: string,
): RawAllocation | null {
  const count = getSpouseCount(input);
  if (count === 0 || !isPositiveR(totalShare)) return null;
  if (input.deceasedGender === 'female') {
    return {
      key: 'husband',
      label: 'همسر دائم (شوهر)',
      group: 'spouse',
      count: 1,
      totalShare,
      reason,
    };
  }
  return {
    key: 'wife',
    label: count > 1 ? `همسران دائم (${toPersianDigits(count)} زوجه)` : 'همسر دائم (زوجه)',
    group: 'spouse',
    count,
    totalShare,
    reason,
    isWife: true,
  };
}

function pushWeightedPair(
  allocations: RawAllocation[],
  params: {
    pool: Rational;
    maleCount: number;
    femaleCount: number;
    maleKey: string;
    femaleKey: string;
    maleLabel: string;
    femaleLabel: string;
    group: InheritanceHeirGroup;
    equalMode: boolean;
    reason: string;
  },
): void {
  const { maleCount, femaleCount, pool, equalMode } = params;
  if (!isPositiveR(pool) || (maleCount <= 0 && femaleCount <= 0)) return;
  const maleWeight = equalMode ? 1 : 2;
  const totalWeight = maleCount * maleWeight + femaleCount;
  if (maleCount > 0) {
    allocations.push({
      key: params.maleKey,
      label: params.maleLabel,
      group: params.group,
      count: maleCount,
      totalShare: mulR(pool, makeRational(maleCount * maleWeight, totalWeight)),
      reason: params.reason,
    });
  }
  if (femaleCount > 0) {
    allocations.push({
      key: params.femaleKey,
      label: params.femaleLabel,
      group: params.group,
      count: femaleCount,
      totalShare: mulR(pool, makeRational(femaleCount, totalWeight)),
      reason: params.reason,
    });
  }
}

function pushBranchShare(
  allocations: RawAllocation[],
  params: {
    keyPrefix: string;
    branchLabel: string;
    group: InheritanceHeirGroup;
    branchShare: Rational;
    sons: number;
    daughters: number;
    equalMode: boolean;
    reason: string;
  },
): void {
  pushWeightedPair(allocations, {
    pool: params.branchShare,
    maleCount: params.sons,
    femaleCount: params.daughters,
    maleKey: `${params.keyPrefix}-sons`,
    femaleKey: `${params.keyPrefix}-daughters`,
    maleLabel: `پسر (${params.branchLabel})`,
    femaleLabel: `دختر (${params.branchLabel})`,
    group: params.group,
    equalMode: params.equalMode,
    reason: params.reason,
  });
}

function validGrandchildBranches(branches: readonly GrandchildBranch[]): GrandchildBranch[] {
  return branches.filter((b) => b.sons + b.daughters > 0);
}

function validSiblingBranches(branches: readonly SiblingChildBranch[]): SiblingChildBranch[] {
  return branches.filter((b) => b.sons + b.daughters > 0);
}

function validClass3Branches(branches: readonly Class3ChildBranch[]): Class3ChildBranch[] {
  return branches.filter((b) => b.sons + b.daughters > 0);
}

function computeClass1(
  input: InheritanceInput,
  warnings: InheritanceWarning[],
): RawAllocation[] {
  const c1 = input.class1;
  const allocations: RawAllocation[] = [];
  const hasDirectChildren = c1.sons > 0 || c1.daughters > 0;
  const activeGrandBranches =
    !hasDirectChildren && c1.useGrandchildren
      ? validGrandchildBranches(c1.grandchildBranches)
      : [];
  const hasDescendant = hasDirectChildren || activeGrandBranches.length > 0;
  const hasParents = c1.fatherAlive || c1.motherAlive;

  if (!hasDescendant && !hasParents) {
    return computeSpouseOnly(input, warnings);
  }

  const spouseShare = getSpouseFixedShare(input, hasDescendant);
  const spouseAllocation = buildSpouseAllocation(
    input,
    spouseShare,
    hasDescendant
      ? 'به‌واسطه وجود اولاد یا اولاد اولاد (مواد ۹۰۰، ۹۰۱ و ۹۱۳ قانون مدنی).'
      : 'در نبود اولاد و اولاد اولاد (مواد ۸۹۹، ۹۰۰ و ۹۱۳ قانون مدنی).',
  );
  if (spouseAllocation) allocations.push(spouseAllocation);

  const isMotherBlockedEffective = c1.motherAlive && c1.fatherAlive && c1.motherBlocked;

  if (!hasDescendant) {
    if (c1.fatherAlive && !c1.motherAlive) {
      allocations.push({
        key: 'father',
        label: 'پدر متوفی',
        group: 'parent',
        count: 1,
        totalShare: subR(ONE, spouseShare),
        reason: 'در نبود اولاد و مادر، تمام باقی‌مانده ترکه به پدر می‌رسد (ماده ۹۰۶).',
      });
    } else if (!c1.fatherAlive && c1.motherAlive) {
      allocations.push({
        key: 'mother',
        label: 'مادر متوفی',
        group: 'parent',
        count: 1,
        totalShare: subR(ONE, spouseShare),
        reason: 'در نبود اولاد و پدر، تمام باقی‌مانده ترکه به مادر می‌رسد (ماده ۹۰۶).',
      });
    } else if (c1.fatherAlive && c1.motherAlive) {
      const motherShare = isMotherBlockedEffective ? makeRational(1, 6) : makeRational(1, 3);
      const fatherShare = subR(subR(ONE, spouseShare), motherShare);
      allocations.push({
        key: 'mother',
        label: 'مادر متوفی',
        group: 'parent',
        count: 1,
        totalShare: motherShare,
        reason: isMotherBlockedEffective
          ? 'به‌واسطه وجود حاجب مادر با شرایط بند ب ماده ۸۹۲، فرض مادر از ۱/۳ به ۱/۶ کاهش یافت.'
          : 'در نبود اولاد و حاجب، فرض مادر ۱/۳ از اصل ترکه است (ماده ۹۰۶).',
      });
      allocations.push({
        key: 'father',
        label: 'پدر متوفی',
        group: 'parent',
        count: 1,
        totalShare: fatherShare,
        reason: 'باقی‌مانده ترکه پس از کسر سهم همسر و فرض مادر به پدر می‌رسد (ماده ۹۰۶).',
      });
    }
    return allocations;
  }

  const sonBranchCount = hasDirectChildren
    ? c1.sons
    : activeGrandBranches.filter((b) => b.parentGender === 'son').length;
  const daughterBranchCount = hasDirectChildren
    ? c1.daughters
    : activeGrandBranches.filter((b) => b.parentGender === 'daughter').length;

  const distributeDescendantPool = (pool: Rational, reason: string): void => {
    if (hasDirectChildren) {
      pushWeightedPair(allocations, {
        pool,
        maleCount: c1.sons,
        femaleCount: c1.daughters,
        maleKey: 'sons',
        femaleKey: 'daughters',
        maleLabel: c1.sons > 1 ? `پسران (${toPersianDigits(c1.sons)} نفر)` : 'پسر',
        femaleLabel: c1.daughters > 1 ? `دختران (${toPersianDigits(c1.daughters)} نفر)` : 'دختر',
        group: 'descendant',
        equalMode: false,
        reason,
      });
      return;
    }

    const totalWeight = sonBranchCount * 2 + daughterBranchCount;
    activeGrandBranches.forEach((branch, index) => {
      const branchWeight = branch.parentGender === 'son' ? 2 : 1;
      const branchShare = mulR(pool, makeRational(branchWeight, totalWeight));
      const parentWord = branch.parentGender === 'son' ? 'پسر فوت‌شده' : 'دختر فوت‌شده';
      pushBranchShare(allocations, {
        keyPrefix: `gc-${branch.id}`,
        branchLabel: `نوه از ${parentWord} ${toPersianDigits(index + 1)}`,
        group: 'descendant',
        branchShare,
        sons: branch.sons,
        daughters: branch.daughters,
        equalMode: false,
        reason: 'قائم‌مقامی اولاد اولاد بر اساس نسل و تقسیم ۲ به ۱ در هر شاخه (ماده ۹۱۱ قانون مدنی).',
      });
    });
  };

  if (!hasParents) {
    distributeDescendantPool(
      subR(ONE, spouseShare),
      sonBranchCount > 0 && daughterBranchCount > 0
        ? 'تقسیم باقی‌مانده ترکه بین اولاد به نسبت پسر ۲ برابر دختر (ماده ۹۰۷).'
        : 'تقسیم باقی‌مانده ترکه به‌صورت بالسویه بین اولاد هم‌جنس (ماده ۹۰۷).',
    );
    return allocations;
  }

  const fatherFixed = c1.fatherAlive ? makeRational(1, 6) : ZERO;
  const motherFixed = c1.motherAlive ? makeRational(1, 6) : ZERO;

  if (sonBranchCount > 0) {
    if (c1.fatherAlive) {
      allocations.push({
        key: 'father',
        label: 'پدر متوفی',
        group: 'parent',
        count: 1,
        totalShare: fatherFixed,
        reason: 'با وجود اولاد/اولاد اولاد، فرض پدر ۱/۶ از اصل ترکه است (ماده ۹۰۹).',
      });
    }
    if (c1.motherAlive) {
      allocations.push({
        key: 'mother',
        label: 'مادر متوفی',
        group: 'parent',
        count: 1,
        totalShare: motherFixed,
        reason: 'با وجود اولاد/اولاد اولاد، فرض مادر ۱/۶ از اصل ترکه است (ماده ۹۰۹).',
      });
    }
    const rem = subR(subR(ONE, spouseShare), addR(fatherFixed, motherFixed));
    distributeDescendantPool(
      rem,
      'پس از پرداخت فروض همسر و ابوین، باقی‌مانده بین اولاد به نسبت پسر ۲ و دختر ۱ تقسیم می‌شود (ماده ۹۰۹).',
    );
    return allocations;
  }

  const daughterFixed =
    daughterBranchCount === 1 ? makeRational(1, 2) : makeRational(2, 3);
  const daughterArtNum = daughterBranchCount === 1 ? '۹۰۸' : '۹۰۹';
  const sumFixed = sumR([spouseShare, fatherFixed, motherFixed, daughterFixed]);
  const cmp = cmpR(sumFixed, ONE);

  let fatherShare = fatherFixed;
  let motherShare = motherFixed;
  let daughterShare = daughterFixed;
  let daughterReason =
    daughterBranchCount === 1
      ? 'فرض یک دختر در نبود پسر، ۱/۲ از اصل ترکه است (مواد ۸۹۹ و ۹۰۸).'
      : 'فرض چند دختر در نبود پسر، مجموعاً ۲/۳ از اصل ترکه است (مواد ۹۰۲ و ۹۰۹).';
  let parentReason = `با وجود دختر/دختران، فرض هر یک از پدر و مادر زنده ۱/۶ است (ماده ${daughterArtNum}).`;

  if (cmp === 1) {
    daughterShare = subR(ONE, sumR([spouseShare, fatherFixed, motherFixed]));
    daughterReason =
      'مجموع فروض بیش از ۱ شد؛ طبق ماده ۹۱۴ قانون مدنی (عدم عول)، کسری فقط بر دختر/دختران وارد می‌شود.';
    warnings.push({
      id: 'class1-deficit',
      tone: 'warning',
      message:
        'مجموع فروض از کل ترکه بیشتر است؛ طبق ماده ۹۱۴ قانون مدنی نقص صرفاً بر سهم دختر (یا دختران) وارد شده است.',
    });
  } else if (cmp === -1) {
    const surplus = subR(ONE, sumFixed);
    const motherEligible = c1.motherAlive && !isMotherBlockedEffective;
    const denominatorPool = sumR([
      fatherFixed,
      motherEligible ? motherFixed : ZERO,
      daughterFixed,
    ]);
    if (c1.fatherAlive) {
      fatherShare = addR(fatherFixed, mulR(surplus, divR(fatherFixed, denominatorPool)));
    }
    if (motherEligible) {
      motherShare = addR(motherFixed, mulR(surplus, divR(motherFixed, denominatorPool)));
      parentReason = `فرض ۱/۶ به‌علاوه سهم از رد مازاد ترکه به نسبت فروض (مواد ۹۰۵ و ${daughterArtNum}).`;
    } else if (c1.motherAlive && isMotherBlockedEffective) {
      parentReason = 'فرض ۱/۶؛ به‌واسطه وجود حاجب مادر (بند ب ماده ۸۹۲) مادر از رد مازاد سهم نمی‌برد.';
    }
    daughterShare = addR(daughterFixed, mulR(surplus, divR(daughterFixed, denominatorPool)));
    daughterReason = `فرض معینه به‌علاوه سهم از رد مازاد ترکه به نسبت فروض (مواد ۹۰۵ و ${daughterArtNum}).`;
  }

  if (c1.fatherAlive) {
    allocations.push({
      key: 'father',
      label: 'پدر متوفی',
      group: 'parent',
      count: 1,
      totalShare: fatherShare,
      reason:
        cmp === -1
          ? `فرض ۱/۶ پدر به‌علاوه سهم او از رد مازاد ترکه به نسبت فروض (مواد ۹۰۵ و ${daughterArtNum}).`
          : parentReason,
    });
  }
  if (c1.motherAlive) {
    allocations.push({
      key: 'mother',
      label: 'مادر متوفی',
      group: 'parent',
      count: 1,
      totalShare: motherShare,
      reason: parentReason,
    });
  }

  distributeDescendantPool(daughterShare, daughterReason);
  return allocations;
}

function computeClass2(
  input: InheritanceInput,
  warnings: InheritanceWarning[],
): RawAllocation[] {
  const c2 = input.class2;
  const allocations: RawAllocation[] = [];

  const paternalGF = c2.hasGrandparents ? c2.paternalGrandfathers : 0;
  const paternalGM = c2.hasGrandparents ? c2.paternalGrandmothers : 0;
  const maternalGF = c2.hasGrandparents ? c2.maternalGrandfathers : 0;
  const maternalGM = c2.hasGrandparents ? c2.maternalGrandmothers : 0;
  const hasGrandparents = paternalGF + paternalGM + maternalGF + maternalGM > 0;

  const fullB = c2.hasSiblings ? c2.fullBrothers : 0;
  const fullS = c2.hasSiblings ? c2.fullSisters : 0;
  const hasFullSibs = fullB + fullS > 0;
  const patB = c2.hasSiblings && !hasFullSibs ? c2.paternalBrothers : 0;
  const patS = c2.hasSiblings && !hasFullSibs ? c2.paternalSisters : 0;
  const matB = c2.hasSiblings ? c2.maternalBrothers : 0;
  const matS = c2.hasSiblings ? c2.maternalSisters : 0;
  const hasDirectSibs = fullB + fullS + patB + patS + matB + matS > 0;

  if (c2.hasSiblings && hasFullSibs && c2.paternalBrothers + c2.paternalSisters > 0) {
    warnings.push({
      id: 'class2-abi-blocked',
      tone: 'info',
      message: 'طبق ماده ۹۱۸ قانون مدنی، با وجود برادر یا خواهر ابوینی، برادر و خواهر ابی از ارث محروم می‌شوند.',
    });
  }

  const rawSibBranches =
    !hasDirectSibs && c2.useSiblingChildren ? validSiblingBranches(c2.siblingChildBranches) : [];
  const hasFullBranch = rawSibBranches.some((b) => b.relation === 'full');
  const activeSibBranches = rawSibBranches.filter(
    (b) => !(hasFullBranch && b.relation === 'paternal'),
  );
  if (hasFullBranch && rawSibBranches.some((b) => b.relation === 'paternal')) {
    warnings.push({
      id: 'class2-branch-abi-blocked',
      tone: 'info',
      message: 'با وجود شاخه ابوینی، فرزندان برادر/خواهر ابی از ارث محروم شده‌اند (مواد ۹۱۸ و ۹۲۵).',
    });
  }

  const patChildBranches = activeSibBranches.filter((b) => b.relation !== 'maternal');
  const matChildBranches = activeSibBranches.filter((b) => b.relation === 'maternal');

  const patDirectSibWeight =
    (hasFullSibs ? fullB : patB) * 2 + (hasFullSibs ? fullS : patS);
  const patBranchWeight = patChildBranches.reduce(
    (sum, b) => sum + (b.parentGender === 'male' ? 2 : 1),
    0,
  );
  const patGPWeight = paternalGF * 2 + paternalGM;
  const totalPatWeight = patDirectSibWeight + patBranchWeight + patGPWeight;

  const matSibCount = matB + matS + matChildBranches.length;
  const matGPCount = maternalGF + maternalGM;
  const totalMatCount = matSibCount + matGPCount;

  const hasPaternalSide = totalPatWeight > 0;
  const hasMaternalSide = totalMatCount > 0;

  if (!hasPaternalSide && !hasMaternalSide) {
    return computeSpouseOnly(input, warnings);
  }

  const spouseShare = getSpouseFixedShare(input, false);
  const spouseAllocation = buildSpouseAllocation(
    input,
    spouseShare,
    'در نبود اولاد و اولاد اولاد، همسر فرض کامل خود را از اصل ترکه می‌برد (مواد ۹۱۳ و ۹۲۷).',
  );
  if (spouseAllocation) allocations.push(spouseAllocation);

  let paternalPool = ZERO;
  let maternalPool = ZERO;
  let maternalReason = 'سهم ۱/۳ سمت مادری با تقسیم بالسویه بین وراث مادری (مواد ۹۲۱، ۹۲۳ و ۹۲۴).';

  if (hasPaternalSide && !hasMaternalSide) {
    paternalPool = subR(ONE, spouseShare);
  } else if (!hasPaternalSide && hasMaternalSide) {
    maternalPool = subR(ONE, spouseShare);
    maternalReason = 'در نبود سمت پدری، تمام باقی‌مانده ترکه به وراث سمت مادری می‌رسد (مواد ۹۰۵، ۹۲۱ و ۹۲۷).';
  } else {
    const singleMaternalSiblingOnly = matGPCount === 0 && matSibCount === 1;
    maternalPool = singleMaternalSiblingOnly ? makeRational(1, 6) : makeRational(1, 3);
    paternalPool = subR(subR(ONE, spouseShare), maternalPool);
    const hasAnySiblings = hasDirectSibs || activeSibBranches.length > 0;
    const matCitation = hasGrandparents
      ? hasAnySiblings
        ? 'ماده ۹۲۴'
        : 'ماده ۹۲۳'
      : 'ماده ۹۲۲';
    maternalReason = singleMaternalSiblingOnly
      ? `فرض یک برادر یا خواهر امی (در نبود جد/جده امی) برابر ۱/۶ از اصل ترکه است (${matCitation}).`
      : `سهم سمت مادری برابر ۱/۳ از اصل ترکه با تقسیم بالسویه است (${matCitation}).`;

    if (isPositiveR(spouseShare)) {
      warnings.push({
        id: 'class2-spouse-deficit',
        tone: 'info',
        message: 'طبق ماده ۹۲۷ قانون مدنی، سهم همسر و خویشان مادری از اصل ترکه پرداخت شده و هرگونه نقص بر سمت پدری وارد می‌شود.',
      });
    }
  }

  if (hasPaternalSide && isPositiveR(paternalPool)) {
    if (paternalGF > 0) {
      allocations.push({
        key: 'c2-pat-gf',
        label: paternalGF > 1 ? `اجداد پدری (${toPersianDigits(paternalGF)} نفر)` : 'جد پدری',
        group: 'grandparent',
        count: paternalGF,
        totalShare: mulR(paternalPool, makeRational(paternalGF * 2, totalPatWeight)),
        reason: 'سهم سمت پدری با نسبت ذکور ۲ برابر اناث (مواد ۹۲۳ و ۹۲۴).',
      });
    }
    if (paternalGM > 0) {
      allocations.push({
        key: 'c2-pat-gm',
        label: paternalGM > 1 ? `جدات پدری (${toPersianDigits(paternalGM)} نفر)` : 'جده پدری',
        group: 'grandparent',
        count: paternalGM,
        totalShare: mulR(paternalPool, makeRational(paternalGM, totalPatWeight)),
        reason: 'سهم سمت پدری با نسبت ذکور ۲ برابر اناث (مواد ۹۲۳ و ۹۲۴).',
      });
    }
    if (hasFullSibs) {
      pushWeightedPair(allocations, {
        pool: mulR(paternalPool, makeRational(fullB * 2 + fullS, totalPatWeight)),
        maleCount: fullB,
        femaleCount: fullS,
        maleKey: 'c2-full-b',
        femaleKey: 'c2-full-s',
        maleLabel: fullB > 1 ? `برادران ابوینی (${toPersianDigits(fullB)} نفر)` : 'برادر ابوینی',
        femaleLabel: fullS > 1 ? `خواهران ابوینی (${toPersianDigits(fullS)} نفر)` : 'خواهر ابوینی',
        group: 'sibling',
        equalMode: false,
        reason: hasGrandparents
          ? 'هم‌درجگی اجداد ابی و اخوه ابوینی در سمت پدری با نسبت ۲ به ۱ (ماده ۹۲۴).'
          : 'تقسیم سهم کلاله ابوینی به نسبت پسر ۲ برابر دختر (مواد ۹۱۹، ۹۲۰ و ۹۲۲).',
      });
    } else if (patB + patS > 0) {
      pushWeightedPair(allocations, {
        pool: mulR(paternalPool, makeRational(patB * 2 + patS, totalPatWeight)),
        maleCount: patB,
        femaleCount: patS,
        maleKey: 'c2-pat-b',
        femaleKey: 'c2-pat-s',
        maleLabel: patB > 1 ? `برادران ابی (${toPersianDigits(patB)} نفر)` : 'برادر ابی',
        femaleLabel: patS > 1 ? `خواهران ابی (${toPersianDigits(patS)} نفر)` : 'خواهر ابی',
        group: 'sibling',
        equalMode: false,
        reason: 'در نبود اخوه ابوینی، کلاله ابی در سمت پدری به نسبت ۲ به ۱ ارث می‌برند (مواد ۹۲۰، ۹۲۲ و ۹۲۴).',
      });
    }
    patChildBranches.forEach((branch, index) => {
      const weight = branch.parentGender === 'male' ? 2 : 1;
      const relWord = branch.relation === 'full' ? 'ابوینی' : 'ابی';
      const parentWord = branch.parentGender === 'male' ? 'برادر' : 'خواهر';
      pushBranchShare(allocations, {
        keyPrefix: `c2-pat-br-${branch.id}`,
        branchLabel: `اولاد ${parentWord} ${relWord} ${toPersianDigits(index + 1)}`,
        group: 'sibling',
        branchShare: mulR(paternalPool, makeRational(weight, totalPatWeight)),
        sons: branch.sons,
        daughters: branch.daughters,
        equalMode: false,
        reason: 'قائم‌مقامی اولاد اخوه ابوینی/ابی با تقسیم ۲ به ۱ در شاخه (ماده ۹۲۵ قانون مدنی).',
      });
    });
  }

  if (hasMaternalSide && isPositiveR(maternalPool)) {
    if (maternalGF > 0) {
      allocations.push({
        key: 'c2-mat-gf',
        label: maternalGF > 1 ? `اجداد مادری (${toPersianDigits(maternalGF)} نفر)` : 'جد مادری',
        group: 'grandparent',
        count: maternalGF,
        totalShare: mulR(maternalPool, makeRational(maternalGF, totalMatCount)),
        reason: maternalReason,
      });
    }
    if (maternalGM > 0) {
      allocations.push({
        key: 'c2-mat-gm',
        label: maternalGM > 1 ? `جدات مادری (${toPersianDigits(maternalGM)} نفر)` : 'جده مادری',
        group: 'grandparent',
        count: maternalGM,
        totalShare: mulR(maternalPool, makeRational(maternalGM, totalMatCount)),
        reason: maternalReason,
      });
    }
    if (matB > 0) {
      allocations.push({
        key: 'c2-mat-b',
        label: matB > 1 ? `برادران امی (${toPersianDigits(matB)} نفر)` : 'برادر امی',
        group: 'sibling',
        count: matB,
        totalShare: mulR(maternalPool, makeRational(matB, totalMatCount)),
        reason: maternalReason,
      });
    }
    if (matS > 0) {
      allocations.push({
        key: 'c2-mat-s',
        label: matS > 1 ? `خواهران امی (${toPersianDigits(matS)} نفر)` : 'خواهر امی',
        group: 'sibling',
        count: matS,
        totalShare: mulR(maternalPool, makeRational(matS, totalMatCount)),
        reason: maternalReason,
      });
    }
    matChildBranches.forEach((branch, index) => {
      const parentWord = branch.parentGender === 'male' ? 'برادر' : 'خواهر';
      pushBranchShare(allocations, {
        keyPrefix: `c2-mat-br-${branch.id}`,
        branchLabel: `اولاد ${parentWord} امی ${toPersianDigits(index + 1)}`,
        group: 'sibling',
        branchShare: mulR(maternalPool, makeRational(1, totalMatCount)),
        sons: branch.sons,
        daughters: branch.daughters,
        equalMode: true,
        reason: 'قائم‌مقامی اولاد کلاله امی با تقسیم بالسویه در شاخه (ماده ۹۲۵ قانون مدنی).',
      });
    });
  }

  return allocations;
}

function computeClass3(
  input: InheritanceInput,
  warnings: InheritanceWarning[],
): RawAllocation[] {
  const c3 = input.class3;
  const allocations: RawAllocation[] = [];

  const patFullM = c3.hasPaternalUncles ? c3.paternalFullMales : 0;
  const patFullF = c3.hasPaternalUncles ? c3.paternalFullFemales : 0;
  const patAbiM = c3.hasPaternalUncles ? c3.paternalAbiMales : 0;
  const patAbiF = c3.hasPaternalUncles ? c3.paternalAbiFemales : 0;
  const patAmiM = c3.hasPaternalUncles ? c3.paternalAmiMales : 0;
  const patAmiF = c3.hasPaternalUncles ? c3.paternalAmiFemales : 0;

  const matFullM = c3.hasMaternalUncles ? c3.maternalFullMales : 0;
  const matFullF = c3.hasMaternalUncles ? c3.maternalFullFemales : 0;
  const matAbiM = c3.hasMaternalUncles ? c3.maternalAbiMales : 0;
  const matAbiF = c3.hasMaternalUncles ? c3.maternalAbiFemales : 0;
  const matAmiM = c3.hasMaternalUncles ? c3.maternalAmiMales : 0;
  const matAmiF = c3.hasMaternalUncles ? c3.maternalAmiFemales : 0;

  const directPatTotal = patFullM + patFullF + patAbiM + patAbiF + patAmiM + patAmiF;
  const directMatTotal = matFullM + matFullF + matAbiM + matAbiF + matAmiM + matAmiF;
  const totalDirect = directPatTotal + directMatTotal;

  const isArticle936 =
    totalDirect === 1 &&
    patAbiM === 1 &&
    c3.article936FullMaleCousin;

  if (isArticle936) {
    const spouseShare = getSpouseFixedShare(input, false);
    const spouseAllocation = buildSpouseAllocation(
      input,
      spouseShare,
      'در نبود اولاد و اولاد اولاد، همسر فرض کامل خود را از اصل ترکه می‌برد (مواد ۹۱۳ و ۹۳۸).',
    );
    if (spouseAllocation) allocations.push(spouseAllocation);
    allocations.push({
      key: 'c3-art936-cousin',
      label: 'پسرعموی ابوینی',
      group: 'paternal_uncle',
      count: 1,
      totalShare: subR(ONE, spouseShare),
      reason: 'استثنای صریح ماده ۹۳۶ قانون مدنی: پسرعموی ابوینی، عموی ابی تنها را از ارث محروم می‌کند.',
    });
    warnings.push({
      id: 'class3-art936',
      tone: 'info',
      message: 'استثنای ماده ۹۳۶ قانون مدنی اعمال شد و عموی ابی تنها توسط پسرعموی ابوینی محروم گردید.',
    });
    return allocations;
  }

  const useDirect = totalDirect > 0;
  const rawChildBranches = !useDirect && c3.useChildren ? validClass3Branches(c3.childBranches) : [];

  const activePatBranchesRaw = rawChildBranches.filter((b) => b.tier === 'paternal');
  const hasPatFullBranch = activePatBranchesRaw.some((b) => b.relation === 'full');
  const activePatBranches = activePatBranchesRaw.filter(
    (b) => !(hasPatFullBranch && b.relation === 'paternal'),
  );

  const activeMatBranchesRaw = rawChildBranches.filter((b) => b.tier === 'maternal');
  const hasMatFullBranch = activeMatBranchesRaw.some((b) => b.relation === 'full');
  const activeMatBranches = activeMatBranchesRaw.filter(
    (b) => !(hasMatFullBranch && b.relation === 'paternal'),
  );

  if (hasPatFullBranch && activePatBranchesRaw.some((b) => b.relation === 'paternal')) {
    warnings.push({
      id: 'class3-pat-branch-abi-blocked',
      tone: 'info',
      message: 'طبق مواد ۹۳۰ و ۹۳۷ قانون مدنی، با وجود شاخه عمو/عمه ابوینی، فرزندان عمو/عمه ابی محروم شده‌اند.',
    });
  }
  if (hasMatFullBranch && activeMatBranchesRaw.some((b) => b.relation === 'paternal')) {
    warnings.push({
      id: 'class3-mat-branch-abi-blocked',
      tone: 'info',
      message: 'طبق مواد ۹۳۰ و ۹۳۷ قانون مدنی، با وجود شاخه دایی/خاله ابوینی، فرزندان دایی/خاله ابی محروم شده‌اند.',
    });
  }

  const hasPatFullDirect = patFullM + patFullF > 0;
  const activePatAbiM = useDirect && !hasPatFullDirect ? patAbiM : 0;
  const activePatAbiF = useDirect && !hasPatFullDirect ? patAbiF : 0;
  if (useDirect && hasPatFullDirect && patAbiM + patAbiF > 0) {
    warnings.push({
      id: 'class3-pat-abi-blocked',
      tone: 'info',
      message: 'طبق ماده ۹۳۰ قانون مدنی، با وجود عمو یا عمه ابوینی، عمو و عمه ابی محروم می‌شوند.',
    });
  }

  const hasMatFullDirect = matFullM + matFullF > 0;
  const activeMatAbiM = useDirect && !hasMatFullDirect ? matAbiM : 0;
  const activeMatAbiF = useDirect && !hasMatFullDirect ? matAbiF : 0;
  if (useDirect && hasMatFullDirect && matAbiM + matAbiF > 0) {
    warnings.push({
      id: 'class3-mat-abi-blocked',
      tone: 'info',
      message: 'طبق ماده ۹۳۰ قانون مدنی، با وجود دایی یا خاله ابوینی، دایی و خاله ابی محروم می‌شوند.',
    });
  }

  const hasPaternalTier = useDirect
    ? patFullM + patFullF + activePatAbiM + activePatAbiF + patAmiM + patAmiF > 0
    : activePatBranches.length > 0;
  const hasMaternalTier = useDirect
    ? matFullM + matFullF + activeMatAbiM + activeMatAbiF + matAmiM + matAmiF > 0
    : activeMatBranches.length > 0;

  if (!hasPaternalTier && !hasMaternalTier) {
    return computeSpouseOnly(input, warnings);
  }

  const spouseShare = getSpouseFixedShare(input, false);
  const spouseAllocation = buildSpouseAllocation(
    input,
    spouseShare,
    'در نبود اولاد و اولاد اولاد، همسر فرض کامل خود را از اصل ترکه می‌برد (مواد ۹۱۳ و ۹۳۸).',
  );
  if (spouseAllocation) allocations.push(spouseAllocation);

  let patTierPool = ZERO;
  let matTierPool = ZERO;

  if (hasPaternalTier && !hasMaternalTier) {
    patTierPool = subR(ONE, spouseShare);
  } else if (!hasPaternalTier && hasMaternalTier) {
    matTierPool = subR(ONE, spouseShare);
  } else {
    matTierPool = makeRational(1, 3);
    patTierPool = subR(subR(ONE, spouseShare), matTierPool);
    if (isPositiveR(spouseShare)) {
      warnings.push({
        id: 'class3-spouse-deficit',
        tone: 'info',
        message: 'طبق ماده ۹۳۸ قانون مدنی، سهم همسر و تیره مادری (اخوال) از اصل ترکه محاسبه و هرگونه نقص بر تیره پدری (اعمام) وارد می‌شود.',
      });
    }
  }

  if (hasPaternalTier && isPositiveR(patTierPool)) {
    const amiBranches = activePatBranches.filter((b) => b.relation === 'maternal');
    const nonAmiBranches = activePatBranches.filter((b) => b.relation !== 'maternal');
    const amiCount = useDirect ? patAmiM + patAmiF : amiBranches.length;
    const nonAmiCount = useDirect
      ? patFullM + patFullF + activePatAbiM + activePatAbiF
      : nonAmiBranches.length;

    let amiPool = ZERO;
    let nonAmiPool = ZERO;
    if (amiCount > 0 && nonAmiCount === 0) {
      amiPool = patTierPool;
    } else if (amiCount === 0 && nonAmiCount > 0) {
      nonAmiPool = patTierPool;
    } else {
      amiPool = mulR(patTierPool, amiCount === 1 ? makeRational(1, 6) : makeRational(1, 3));
      nonAmiPool = subR(patTierPool, amiPool);
    }

    if (useDirect) {
      if (amiCount > 0) {
        pushWeightedPair(allocations, {
          pool: amiPool,
          maleCount: patAmiM,
          femaleCount: patAmiF,
          maleKey: 'c3-pat-ami-m',
          femaleKey: 'c3-pat-ami-f',
          maleLabel: patAmiM > 1 ? `عموهای امی (${toPersianDigits(patAmiM)} نفر)` : 'عموی امی',
          femaleLabel: patAmiF > 1 ? `عمه‌های امی (${toPersianDigits(patAmiF)} نفر)` : 'عمه امی',
          group: 'paternal_uncle',
          equalMode: true,
          reason:
            nonAmiCount > 0
              ? 'سهم اعمام امی (۱/۶ برای یک نفر، ۱/۳ برای چند نفر) از تیره پدری به‌صورت بالسویه (ماده ۹۳۲).'
              : 'تقسیم سهم اعمام امی مطلقاً به‌صورت بالسویه بین عمو و عمه (ماده ۹۳۱).',
        });
      }
      if (nonAmiCount > 0) {
        const useFull = hasPatFullDirect;
        pushWeightedPair(allocations, {
          pool: nonAmiPool,
          maleCount: useFull ? patFullM : activePatAbiM,
          femaleCount: useFull ? patFullF : activePatAbiF,
          maleKey: useFull ? 'c3-pat-full-m' : 'c3-pat-abi-m',
          femaleKey: useFull ? 'c3-pat-full-f' : 'c3-pat-abi-f',
          maleLabel: useFull
            ? patFullM > 1 ? `عموهای ابوینی (${toPersianDigits(patFullM)} نفر)` : 'عموی ابوینی'
            : activePatAbiM > 1 ? `عموهای ابی (${toPersianDigits(activePatAbiM)} نفر)` : 'عموی ابی',
          femaleLabel: useFull
            ? patFullF > 1 ? `عمه‌های ابوینی (${toPersianDigits(patFullF)} نفر)` : 'عمه ابوینی'
            : activePatAbiF > 1 ? `عمه‌های ابی (${toPersianDigits(activePatAbiF)} نفر)` : 'عمه ابی',
          group: 'paternal_uncle',
          equalMode: false,
          reason: 'تقسیم تیره اعمام ابوینی/ابی به نسبت عمو ۲ برابر عمه (مواد ۹۳۱، ۹۳۲ و ۹۳۵).',
        });
      }
    } else {
      amiBranches.forEach((branch, index) => {
        const parentWord = branch.parentGender === 'male' ? 'عموی امی' : 'عمه امی';
        pushBranchShare(allocations, {
          keyPrefix: `c3-pat-ami-br-${branch.id}`,
          branchLabel: `اولاد ${parentWord} ${toPersianDigits(index + 1)}`,
          group: 'paternal_uncle',
          branchShare: mulR(amiPool, makeRational(1, amiCount)),
          sons: branch.sons,
          daughters: branch.daughters,
          equalMode: true,
          reason: 'قائم‌مقامی اولاد اعمام امی با تقسیم بالسویه در شاخه (ماده ۹۳۷).',
        });
      });

      const nonAmiWeight = nonAmiBranches.reduce(
        (sum, b) => sum + (b.parentGender === 'male' ? 2 : 1),
        0,
      );
      nonAmiBranches.forEach((branch, index) => {
        const relWord = branch.relation === 'full' ? 'ابوینی' : 'ابی';
        const parentWord = branch.parentGender === 'male' ? 'عموی' : 'عمه';
        const weight = branch.parentGender === 'male' ? 2 : 1;
        pushBranchShare(allocations, {
          keyPrefix: `c3-pat-nonami-br-${branch.id}`,
          branchLabel: `اولاد ${parentWord} ${relWord} ${toPersianDigits(index + 1)}`,
          group: 'paternal_uncle',
          branchShare: mulR(nonAmiPool, makeRational(weight, nonAmiWeight)),
          sons: branch.sons,
          daughters: branch.daughters,
          equalMode: false,
          reason: 'قائم‌مقامی اولاد اعمام ابوینی/ابی با تقسیم ۲ به ۱ در شاخه (ماده ۹۳۷ و نظر مشهور).',
        });
      });
    }
  }

  if (hasMaternalTier && isPositiveR(matTierPool)) {
    const amiBranches = activeMatBranches.filter((b) => b.relation === 'maternal');
    const nonAmiBranches = activeMatBranches.filter((b) => b.relation !== 'maternal');
    const amiCount = useDirect ? matAmiM + matAmiF : amiBranches.length;
    const nonAmiCount = useDirect
      ? matFullM + matFullF + activeMatAbiM + activeMatAbiF
      : nonAmiBranches.length;

    let amiPool = ZERO;
    let nonAmiPool = ZERO;
    if (amiCount > 0 && nonAmiCount === 0) {
      amiPool = matTierPool;
    } else if (amiCount === 0 && nonAmiCount > 0) {
      nonAmiPool = matTierPool;
    } else {
      amiPool = mulR(matTierPool, amiCount === 1 ? makeRational(1, 6) : makeRational(1, 3));
      nonAmiPool = subR(matTierPool, amiPool);
    }

    if (useDirect) {
      if (amiCount > 0) {
        pushWeightedPair(allocations, {
          pool: amiPool,
          maleCount: matAmiM,
          femaleCount: matAmiF,
          maleKey: 'c3-mat-ami-m',
          femaleKey: 'c3-mat-ami-f',
          maleLabel: matAmiM > 1 ? `دایی‌های امی (${toPersianDigits(matAmiM)} نفر)` : 'دایی امی',
          femaleLabel: matAmiF > 1 ? `خاله‌های امی (${toPersianDigits(matAmiF)} نفر)` : 'خاله امی',
          group: 'maternal_uncle',
          equalMode: true,
          reason:
            nonAmiCount > 0
              ? 'سهم اخوال امی (۱/۶ برای یک نفر، ۱/۳ برای چند نفر) از تیره مادری به‌صورت بالسویه (ماده ۹۳۴).'
              : 'تقسیم سهم اخوال مطلقاً به‌صورت بالسویه بین دایی و خاله (ماده ۹۳۳).',
        });
      }
      if (nonAmiCount > 0) {
        const useFull = hasMatFullDirect;
        pushWeightedPair(allocations, {
          pool: nonAmiPool,
          maleCount: useFull ? matFullM : activeMatAbiM,
          femaleCount: useFull ? matFullF : activeMatAbiF,
          maleKey: useFull ? 'c3-mat-full-m' : 'c3-mat-abi-m',
          femaleKey: useFull ? 'c3-mat-full-f' : 'c3-mat-abi-f',
          maleLabel: useFull
            ? matFullM > 1 ? `دایی‌های ابوینی (${toPersianDigits(matFullM)} نفر)` : 'دایی ابوینی'
            : activeMatAbiM > 1 ? `دایی‌های ابی (${toPersianDigits(activeMatAbiM)} نفر)` : 'دایی ابی',
          femaleLabel: useFull
            ? matFullF > 1 ? `خاله‌های ابوینی (${toPersianDigits(matFullF)} نفر)` : 'خاله ابوینی'
            : activeMatAbiF > 1 ? `خاله‌های ابی (${toPersianDigits(activeMatAbiF)} نفر)` : 'خاله ابی',
          group: 'maternal_uncle',
          equalMode: true,
          reason: 'تقسیم سهم اخوال ابوینی/ابی مطلقاً به‌صورت بالسویه (مواد ۹۳۳ و ۹۳۴ قانون مدنی).',
        });
      }
    } else {
      amiBranches.forEach((branch, index) => {
        const parentWord = branch.parentGender === 'male' ? 'دایی امی' : 'خاله امی';
        pushBranchShare(allocations, {
          keyPrefix: `c3-mat-ami-br-${branch.id}`,
          branchLabel: `اولاد ${parentWord} ${toPersianDigits(index + 1)}`,
          group: 'maternal_uncle',
          branchShare: mulR(amiPool, makeRational(1, amiCount)),
          sons: branch.sons,
          daughters: branch.daughters,
          equalMode: true,
          reason: 'قائم‌مقامی اولاد اخوال امی با تقسیم بالسویه در شاخه (ماده ۹۳۷).',
        });
      });
      nonAmiBranches.forEach((branch, index) => {
        const relWord = branch.relation === 'full' ? 'ابوینی' : 'ابی';
        const parentWord = branch.parentGender === 'male' ? 'دایی' : 'خاله';
        pushBranchShare(allocations, {
          keyPrefix: `c3-mat-nonami-br-${branch.id}`,
          branchLabel: `اولاد ${parentWord} ${relWord} ${toPersianDigits(index + 1)}`,
          group: 'maternal_uncle',
          branchShare: mulR(nonAmiPool, makeRational(1, nonAmiCount)),
          sons: branch.sons,
          daughters: branch.daughters,
          equalMode: true,
          reason: 'قائم‌مقامی اولاد اخوال ابوینی/ابی با تقسیم بالسویه در شاخه (مواد ۹۳۳ و ۹۳۷).',
        });
      });
    }
  }

  return allocations;
}

function computeSpouseOnly(
  input: InheritanceInput,
  warnings: InheritanceWarning[],
): RawAllocation[] {
  const count = getSpouseCount(input);
  if (count === 0) return [];
  if (input.deceasedGender === 'female') {
    return [
      {
        key: 'husband',
        label: 'همسر دائم (شوهر)',
        group: 'spouse',
        count: 1,
        totalShare: ONE,
        reason: 'در نبود هرگونه وارث نسبی، کل ترکه به شوهر می‌رسد (ماده ۹۴۹ قانون مدنی).',
      },
    ];
  }
  warnings.push({
    id: 'sole-wife-state',
    tone: 'warning',
    message:
      'طبق ماده ۹۴۹ و ۸۶۶ قانون مدنی، در نبود هیچ وارث نسبی، زوجه (یا زوجه‌ها) فقط ۱/۴ ترکه را می‌برند و ۳/۴ باقی‌مانده متعلق به حاکم (بلاوارث) است.',
  });
  return [
    {
      key: 'wife',
      label: count > 1 ? `همسران دائم (${toPersianDigits(count)} زوجه)` : 'همسر دائم (زوجه)',
      group: 'spouse',
      count,
      totalShare: makeRational(1, 4),
      reason: 'انحصار وارث به زوجه؛ سهم او فقط فرض ۱/۴ است و از رد سهم نمی‌برد (ماده ۹۴۹).',
      isWife: true,
    },
    {
      key: 'state',
      label: 'بقیه‌السهم (بلاوارث / حاکم)',
      group: 'state',
      count: 1,
      totalShare: makeRational(3, 4),
      reason: 'باقی‌مانده ترکه در نبود وارث نسبی پس از فرض ۱/۴ زوجه متعلق به حاکم است (مواد ۸۶۶ و ۹۴۹).',
      isState: true,
    },
  ];
}

export function calculateInheritance(input: InheritanceInput): InheritanceResult {
  const warnings: InheritanceWarning[] = [];

  if (input.flags.hasPregnancy) {
    warnings.push({
      id: 'flag-pregnancy',
      tone: 'warning',
      message:
        'طبق مواد ۸۷۵ تا ۸۷۸ قانون مدنی، در صورت وجود جنین (حمل) تقسیم نهایی باید متوقف شود یا سهم دو پسر هم‌طبقه کنار گذاشته شود.',
    });
  }
  if (input.flags.hasAbsentHeir) {
    warnings.push({
      id: 'flag-absent',
      tone: 'warning',
      message:
        'طبق ماده ۸۷۹ قانون مدنی، اگر یکی از وراث غایب مفقودالاثر است، سهم او باید تا زمان اثبات حیات یا فوت فرضی محفوظ بماند.',
    });
  }

  let rawAllocations: RawAllocation[] = [];
  if (input.activeClass === 'class1') {
    rawAllocations = computeClass1(input, warnings);
  } else if (input.activeClass === 'class2') {
    rawAllocations = computeClass2(input, warnings);
  } else if (input.activeClass === 'class3') {
    rawAllocations = computeClass3(input, warnings);
  } else {
    rawAllocations = computeSpouseOnly(input, warnings);
  }

  if (rawAllocations.length === 0) {
    return {
      status: 'empty',
      message: 'حداقل یک وارث زنده یا همسر دائم را انتخاب کنید تا سهم‌الارث محاسبه شود.',
      activeClass: input.activeClass,
      rows: [],
      totalCheck: serializeR(ZERO),
      warnings,
      estateSummary: null,
      hasHighIntentFlag: false,
      calloutTitle: '',
      calloutDescription: '',
      summaryText: '',
    };
  }

  let effectiveActiveClass = input.activeClass;
  if (
    input.activeClass !== 'spouse_only' &&
    rawAllocations.every((a) => a.group === 'spouse' || a.group === 'state')
  ) {
    effectiveActiveClass = 'spouse_only';
    warnings.push({
      id: 'fallback-spouse-only',
      tone: 'info',
      message:
        'هیچ وارث نسبی در طبقه انتخاب‌شده وارد نشده است؛ محاسبه بر اساس انحصار وارث به همسر دائم (ماده ۹۴۹ قانون مدنی) انجام شد.',
    });
  }

  let estateSummary: InheritanceEstateSummary | null = null;
  let netMovable = 0n;
  let netImmovable = 0n;
  let netTotal = 0n;
  let hasImmovableForWife = false;
  let willExceeded = false;

  const hasWife = rawAllocations.some((a) => a.isWife);
  if (input.estate.enabled) {
    const movable = parseBigIntSafe(input.estate.movableToman);
    const immovable = parseBigIntSafe(input.estate.immovableToman);
    const debts = parseBigIntSafe(input.estate.debtsToman);
    const requestedWill = parseBigIntSafe(input.estate.willToman);
    const gross = movable + immovable;

    if (gross > 0n) {
      const afterDebts = gross > debts ? gross - debts : 0n;
      const maxAutoWill = afterDebts / 3n;
      const effectiveWill = input.estate.willApprovedByHeirs
        ? requestedWill > afterDebts
          ? afterDebts
          : requestedWill
        : requestedWill > maxAutoWill
          ? maxAutoWill
          : requestedWill;

      if (!input.estate.willApprovedByHeirs && requestedWill > maxAutoWill) {
        willExceeded = true;
        warnings.push({
          id: 'will-exceeds-third',
          tone: 'warning',
          message:
            'مبلغ وصیت از ۱/۳ ترکه پس از کسر دیون بیشتر است؛ مازاد بر ثلث بدون اجازه سایر وراث نافذ نیست و فعلاً ۱/۳ لحاظ شده است (ماده ۸۴۳ و ۸۶۹).',
        });
      }

      netTotal = afterDebts > effectiveWill ? afterDebts - effectiveWill : 0n;
      if (netTotal > 0n) {
        netMovable = mulBigIntByRationalRounded(netTotal, makeRational(movable, gross));
        netImmovable = netTotal - netMovable;
      }
      hasImmovableForWife = hasWife && netImmovable > 0n;

      if (hasImmovableForWife && (debts > 0n || effectiveWill > 0n)) {
        warnings.push({
          id: 'estate-pro-rata',
          tone: 'info',
          message:
            'دیون و وصیت برای تفکیک سهم زوجه به‌صورت تناسبی میان اموال منقول و غیرمنقول سرشکن شده‌اند.',
        });
      }

      estateSummary = {
        grossToman: gross.toString(),
        movableToman: movable.toString(),
        immovableToman: immovable.toString(),
        debtsToman: debts.toString(),
        effectiveWillToman: effectiveWill.toString(),
        maxAutoWillToman: maxAutoWill.toString(),
        netToman: netTotal.toString(),
        hasImmovableForWife,
      };
    } else {
      warnings.push({
        id: 'estate-empty-value',
        tone: 'info',
        message:
          'برای محاسبه مبلغ تومانی، ارزش اموال منقول یا غیرمنقول را بزرگ‌تر از صفر وارد کنید.',
      });
    }
  }

  if (hasWife) {
    warnings.push({
      id: 'wife-article-946',
      tone: 'info',
      message: hasImmovableForWife
        ? 'طبق ماده ۹۴۶ اصلاحی ۱۳۸۷ (و تبصره ۱۳۸۹)، زوجه سهم خود را از عین اموال منقول و از قیمت اموال غیرمنقول (عرصه و اعیان) دریافت می‌کند.'
        : 'طبق ماده ۹۴۶ اصلاحی ۱۳۸۷، اگر در ترکه ملک یا زمین وجود داشته باشد، سهم زوجه از قیمت عرصه و اعیان محاسبه می‌شود.',
    });
  }

  const totalCheck = sumR(rawAllocations.map((a) => a.totalShare));
  const rows: InheritanceResultRow[] = rawAllocations.map((alloc) => {
    const perPersonShare = divR(alloc.totalShare, makeRational(alloc.count, 1));
    const hasAmounts = estateSummary !== null;
    const totalAmt = hasAmounts ? mulBigIntByRationalRounded(netTotal, alloc.totalShare) : 0n;
    const perPersonAmt = hasAmounts
      ? mulBigIntByRationalRounded(netTotal, perPersonShare)
      : 0n;
    const movableAmt = hasAmounts
      ? mulBigIntByRationalRounded(netMovable, alloc.totalShare)
      : 0n;
    const immovableAmt = hasAmounts ? totalAmt - movableAmt : 0n;

    let assetNote = 'از ترکه خالص';
    if (alloc.isState) {
      assetNote = 'بلاوارث (ماده ۹۴۹)';
    } else if (alloc.key === 'husband') {
      assetNote = 'عین منقول و غیرمنقول (م ۹۴۶)';
    } else if (alloc.isWife) {
      assetNote = hasImmovableForWife
        ? 'عین منقول + قیمت غیرمنقول (م ۹۴۶)'
        : 'عین منقول و قیمت عرصه و اعیان (م ۹۴۶)';
    }

    return {
      key: alloc.key,
      label: alloc.label,
      group: alloc.group,
      count: alloc.count,
      totalShare: serializeR(alloc.totalShare),
      perPersonShare: serializeR(perPersonShare),
      percent: rationalToPercent(alloc.totalShare, 2),
      perPersonPercent: rationalToPercent(perPersonShare, 2),
      assetNote,
      reason: alloc.reason,
      totalAmountToman: hasAmounts ? totalAmt.toString() : null,
      perPersonAmountToman: hasAmounts ? perPersonAmt.toString() : null,
      movableAmountToman: hasAmounts && alloc.isWife && hasImmovableForWife ? movableAmt.toString() : null,
      immovableAmountToman: hasAmounts && alloc.isWife && hasImmovableForWife ? immovableAmt.toString() : null,
    };
  });

  if (estateSummary !== null && netTotal > 0n) {
    const roundedSum = rows.reduce((sum, r) => sum + BigInt(r.totalAmountToman ?? '0'), 0n);
    const hasPerPersonRoundingDrift = rows.some(
      (r) =>
        r.count > 1 &&
        BigInt(r.perPersonAmountToman ?? '0') * BigInt(r.count) !==
          BigInt(r.totalAmountToman ?? '0'),
    );
    if (roundedSum !== netTotal || hasPerPersonRoundingDrift) {
      warnings.push({
        id: 'estate-rounding-note',
        tone: 'info',
        message:
          'به‌دلیل گرد کردن مبالغ به تومان نزدیک‌تر، ممکن است جمع عددی ردیف‌ها یا ضرب سهم هر نفر در تعداد چند تومان اختلاف نمایشی داشته باشد.',
      });
    }
  }

  const isSoleWifeState =
    effectiveActiveClass === 'spouse_only' && input.deceasedGender === 'male';

  const hasHighIntentFlag =
    input.flags.hasDispute ||
    hasImmovableForWife ||
    input.flags.hasPregnancy ||
    input.flags.hasAbsentHeir ||
    willExceeded ||
    isSoleWifeState;

  let calloutTitle = 'محاسبه دقیق سهم‌الارث انجام شد؛ گام بعدی تقسیم رسمی یا انحصار وراثت است';
  let calloutDescription =
    'در صورت نیاز به تنظیم دادخواست انحصار وراثت، تقسیم ترکه یا بررسی اسناد قبل از امضای توافق‌نامه بین وراث، می‌توانید خلاصه همین محاسبه را برای ارزیابی ارسال کنید.';

  if (input.flags.hasDispute) {
    calloutTitle = 'با وجود اختلاف بین وراث، معامله یا تقسیم غیررسمی پرریسک است';
    calloutDescription =
      'وقتی یکی از وراث همکاری نمی‌کند، اقدام درست ثبت درخواست تحریر ترکه یا دستور فروش ملک مشاع است. خلاصه محاسبه را برای بررسی مسیر قانونی بفرستید.';
  } else if (isSoleWifeState) {
    calloutTitle = 'در انحصار وارث به زوجه، ۳/۴ باقی‌مانده متعلق به حاکم است';
    calloutDescription =
      'پیش از هر اقدام برای انتقال اموال، اطمینان یابید که هیچ وارث نسبی در طبقات اول تا سوم وجود ندارد؛ زیرا طبق ماده ۹۴۹ فقط ۱/۴ ترکه به زوجه می‌رسد.';
  } else if (hasImmovableForWife) {
    calloutTitle = 'در ترکه غیرمنقول، تعیین سهم زوجه نیازمند کارشناسی دقیق قیمت است';
    calloutDescription =
      'طبق ماده ۹۴۶ و ۹۴۸، در صورت عدم پرداخت قیمت عرصه و اعیان، زوجه حق استیفا از عین مال را دارد. پیش از توافق روی ارزش ملک با وکیل مشورت کنید.';
  } else if (willExceeded) {
    calloutTitle = 'مبلغ وصیت از یک‌سوم ترکه بیشتر است و نیاز به بررسی تنفیذ دارد';
    calloutDescription =
      'طبق مواد ۸۴۳ و ۸۶۹ قانون مدنی، مازاد بر ثلث بدون اجازه سایر وراث نافذ نیست. پیش از تقسیم ترکه، متن وصیت‌نامه و توافق وراث را بررسی کنید.';
  } else if (input.flags.hasPregnancy || input.flags.hasAbsentHeir) {
    calloutTitle = 'وجود جنین یا غایب مفقودالاثر تقسیم قطعی ارث را مشروط می‌کند';
    calloutDescription =
      'پیش از تنظیم سند تقسیم‌نامه بین سایر وراث، لازم است سهم محفوظ مطابق مواد ۸۷۸ و ۸۷۹ قانون مدنی به صورت رسمی محاسبه و تامین شود.';
  }

  const summaryLines = [
    'خلاصه محاسبه سهم‌الارث (موسسه حقوقی وکیل مالی):',
    ...rows.map((row) => {
      const shareStr = formatSerializedFractionFa(row.totalShare);
      const perStr =
        row.count > 1 ? ` (هر نفر ${formatSerializedFractionFa(row.perPersonShare)})` : '';
      const amtStr = row.totalAmountToman
        ? ` — ${formatBigIntGroupedFa(row.totalAmountToman)} تومان`
        : '';
      return `• ${row.label}: ${shareStr}${perStr} (${toPersianDigits(row.percent)}٪)${amtStr}`;
    }),
  ];
  if (estateSummary) {
    summaryLines.push(`ترکه خالص قابل تقسیم: ${formatBigIntGroupedFa(estateSummary.netToman)} تومان`);
  }

  return {
    status: 'ok',
    message: null,
    activeClass: effectiveActiveClass,
    rows,
    totalCheck: serializeR(totalCheck),
    warnings,
    estateSummary,
    hasHighIntentFlag,
    calloutTitle,
    calloutDescription,
    summaryText: summaryLines.join('\n'),
  };
}
