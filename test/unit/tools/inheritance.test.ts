import { describe, expect, it } from 'vitest';
import { calculateInheritance } from '~/core/tools/inheritance';
import {
  addR,
  divR,
  makeRational,
  mulR,
  subR,
} from '~/core/tools/inheritanceFraction';
import { InheritanceInputSchema, type InheritanceResult } from '~/domain/tools/inheritance';

function findShare(result: InheritanceResult, key: string): string {
  const row = result.rows.find((item) => item.key === key);
  if (!row) return '0/1';
  return `${row.totalShare.n}/${row.totalShare.d}`;
}

function expectTotalOne(result: InheritanceResult): void {
  expect(result.status).toBe('ok');
  expect(result.totalCheck).toEqual({ n: '1', d: '1' });
}

describe('core/tools/inheritanceFraction', () => {
  it('performs exact reduced BigInt rational arithmetic', () => {
    expect(addR(makeRational(1, 6), makeRational(1, 3))).toEqual({ n: 1n, d: 2n });
    expect(subR(makeRational(1, 1), makeRational(1, 8))).toEqual({ n: 7n, d: 8n });
    expect(mulR(makeRational(2, 3), makeRational(3, 4))).toEqual({ n: 1n, d: 2n });
    expect(divR(makeRational(1, 4), makeRational(2, 1))).toEqual({ n: 1n, d: 8n });
  });
});

describe('core/tools/inheritance — Iranian Civil Code', () => {
  it('handles sole spouse rules (Article 949)', () => {
    const soleHusband = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'female',
        spouseCount: 1,
        activeClass: 'spouse_only',
      }),
    );
    expectTotalOne(soleHusband);
    expect(findShare(soleHusband, 'husband')).toBe('1/1');

    const soleTwoWives = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'male',
        spouseCount: 2,
        activeClass: 'spouse_only',
      }),
    );
    expectTotalOne(soleTwoWives);
    expect(findShare(soleTwoWives, 'wife')).toBe('1/4');
    expect(soleTwoWives.rows.find((r) => r.key === 'wife')?.perPersonShare).toEqual({
      n: '1',
      d: '8',
    });
    expect(findShare(soleTwoWives, 'state')).toBe('3/4');
  });

  it('calculates Class 1 without children and respects mother block (Articles 892 & 906)', () => {
    const unblocked = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'female',
        spouseCount: 1,
        activeClass: 'class1',
        class1: { fatherAlive: true, motherAlive: true, motherBlocked: false },
      }),
    );
    expectTotalOne(unblocked);
    expect(findShare(unblocked, 'husband')).toBe('1/2');
    expect(findShare(unblocked, 'mother')).toBe('1/3');
    expect(findShare(unblocked, 'father')).toBe('1/6');

    const blocked = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'female',
        spouseCount: 1,
        activeClass: 'class1',
        class1: { fatherAlive: true, motherAlive: true, motherBlocked: true },
      }),
    );
    expectTotalOne(blocked);
    expect(findShare(blocked, 'husband')).toBe('1/2');
    expect(findShare(blocked, 'mother')).toBe('1/6');
    expect(findShare(blocked, 'father')).toBe('1/3');
  });

  it('calculates Class 1 with children, deficit on daughter (Art 914), and surplus return (Art 908)', () => {
    const withSonAndDaughter = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'female',
        spouseCount: 1,
        activeClass: 'class1',
        class1: { fatherAlive: true, motherAlive: true, sons: 1, daughters: 1 },
      }),
    );
    expectTotalOne(withSonAndDaughter);
    expect(findShare(withSonAndDaughter, 'husband')).toBe('1/4');
    expect(findShare(withSonAndDaughter, 'father')).toBe('1/6');
    expect(findShare(withSonAndDaughter, 'mother')).toBe('1/6');
    expect(findShare(withSonAndDaughter, 'sons')).toBe('5/18');
    expect(findShare(withSonAndDaughter, 'daughters')).toBe('5/36');

    const deficit = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'female',
        spouseCount: 1,
        activeClass: 'class1',
        class1: { fatherAlive: true, motherAlive: true, daughters: 2 },
      }),
    );
    expectTotalOne(deficit);
    expect(findShare(deficit, 'husband')).toBe('1/4');
    expect(findShare(deficit, 'father')).toBe('1/6');
    expect(findShare(deficit, 'mother')).toBe('1/6');
    expect(findShare(deficit, 'daughters')).toBe('5/12');

    const surplusMotherBlocked = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'male',
        spouseCount: 1,
        activeClass: 'class1',
        class1: { fatherAlive: true, motherAlive: true, motherBlocked: true, daughters: 1 },
      }),
    );
    expectTotalOne(surplusMotherBlocked);
    expect(findShare(surplusMotherBlocked, 'wife')).toBe('1/8');
    expect(findShare(surplusMotherBlocked, 'mother')).toBe('1/6');
    expect(findShare(surplusMotherBlocked, 'father')).toBe('17/96');
    expect(findShare(surplusMotherBlocked, 'daughters')).toBe('51/96');
  });

  it('calculates Class 1 grandchildren by branch representation (Article 911)', () => {
    const grandchildren = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'male',
        spouseCount: 0,
        activeClass: 'class1',
        class1: {
          useGrandchildren: true,
          grandchildBranches: [
            { id: 'b1', parentGender: 'son', sons: 0, daughters: 1 },
            { id: 'b2', parentGender: 'daughter', sons: 1, daughters: 0 },
          ],
        },
      }),
    );
    expectTotalOne(grandchildren);
    expect(findShare(grandchildren, 'gc-b1-daughters')).toBe('2/3');
    expect(findShare(grandchildren, 'gc-b2-sons')).toBe('1/3');
  });

  it('calculates Class 2 blocking, maternal equality, and spouse deficit (Articles 918–927)', () => {
    const fullBlocksPaternal = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'male',
        spouseCount: 0,
        activeClass: 'class2',
        class2: { hasSiblings: true, fullBrothers: 1, paternalBrothers: 1 },
      }),
    );
    expectTotalOne(fullBlocksPaternal);
    expect(findShare(fullBlocksPaternal, 'c2-full-b')).toBe('1/1');
    expect(fullBlocksPaternal.rows.some((r) => r.key === 'c2-pat-b')).toBe(false);

    const husbandAndGrandparents = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'female',
        spouseCount: 1,
        activeClass: 'class2',
        class2: {
          hasGrandparents: true,
          paternalGrandfathers: 1,
          maternalGrandfathers: 1,
          hasSiblings: false,
        },
      }),
    );
    expectTotalOne(husbandAndGrandparents);
    expect(findShare(husbandAndGrandparents, 'husband')).toBe('1/2');
    expect(findShare(husbandAndGrandparents, 'c2-mat-gf')).toBe('1/3');
    expect(findShare(husbandAndGrandparents, 'c2-pat-gf')).toBe('1/6');

    const singleMaternalAndPaternalGp = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'male',
        spouseCount: 0,
        activeClass: 'class2',
        class2: {
          hasGrandparents: true,
          paternalGrandfathers: 1,
          hasSiblings: true,
          maternalSisters: 1,
        },
      }),
    );
    expectTotalOne(singleMaternalAndPaternalGp);
    expect(findShare(singleMaternalAndPaternalGp, 'c2-mat-s')).toBe('1/6');
    expect(findShare(singleMaternalAndPaternalGp, 'c2-pat-gf')).toBe('5/6');
  });

  it('calculates Class 3 tiers, Article 936 exception, and spouse deficit (Articles 930–938)', () => {
    const bothTiersWithHusband = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'female',
        spouseCount: 1,
        activeClass: 'class3',
        class3: {
          hasPaternalUncles: true,
          paternalFullMales: 1,
          hasMaternalUncles: true,
          maternalFullMales: 1,
          maternalFullFemales: 1,
        },
      }),
    );
    expectTotalOne(bothTiersWithHusband);
    expect(findShare(bothTiersWithHusband, 'husband')).toBe('1/2');
    expect(findShare(bothTiersWithHusband, 'c3-mat-full-m')).toBe('1/6');
    expect(findShare(bothTiersWithHusband, 'c3-mat-full-f')).toBe('1/6');
    expect(findShare(bothTiersWithHusband, 'c3-pat-full-m')).toBe('1/6');

    const art936 = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'male',
        spouseCount: 0,
        activeClass: 'class3',
        class3: {
          hasPaternalUncles: true,
          paternalAbiMales: 1,
          article936FullMaleCousin: true,
        },
      }),
    );
    expectTotalOne(art936);
    expect(findShare(art936, 'c3-art936-cousin')).toBe('1/1');

    const mixedPaternalAmi = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'male',
        spouseCount: 0,
        activeClass: 'class3',
        class3: {
          hasPaternalUncles: true,
          paternalFullMales: 1,
          paternalAmiMales: 1,
          paternalAmiFemales: 1,
        },
      }),
    );
    expectTotalOne(mixedPaternalAmi);
    expect(findShare(mixedPaternalAmi, 'c3-pat-ami-m')).toBe('1/6');
    expect(findShare(mixedPaternalAmi, 'c3-pat-ami-f')).toBe('1/6');
    expect(findShare(mixedPaternalAmi, 'c3-pat-full-m')).toBe('2/3');
  });

  it('deducts debts, caps unapproved will at 1/3, and splits movable/immovable for wife (Art 946)', () => {
    const withEstate = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'male',
        spouseCount: 1,
        activeClass: 'class1',
        class1: { sons: 1 },
        estate: {
          enabled: true,
          movableToman: '200000000',
          immovableToman: '1000000000',
          debtsToman: '300000000',
          willToman: '500000000',
          willApprovedByHeirs: false,
        },
      }),
    );
    expectTotalOne(withEstate);
    expect(withEstate.estateSummary?.effectiveWillToman).toBe('300000000');
    expect(withEstate.estateSummary?.netToman).toBe('600000000');
    expect(withEstate.estateSummary?.hasImmovableForWife).toBe(true);
    expect(withEstate.warnings.some((w) => w.id === 'will-exceeds-third')).toBe(true);

    const wifeRow = withEstate.rows.find((r) => r.key === 'wife');
    expect(wifeRow?.totalAmountToman).toBe('75000000');
    expect(
      BigInt(wifeRow?.movableAmountToman ?? '0') + BigInt(wifeRow?.immovableAmountToman ?? '0'),
    ).toBe(75000000n);
  });
});
