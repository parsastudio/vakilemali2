import { describe, expect, it } from 'vitest';
import { calculateInheritance } from '~/core/tools/inheritance';
import {
  addR,
  divR,
  formatBigIntGroupedFa,
  formatSerializedFractionFa,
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
    expect(makeRational(2, -6)).toEqual({ n: -1n, d: 3n });
    expect(() => makeRational(1, 0)).toThrow();
    expect(() => divR(makeRational(1, 2), makeRational(0, 1))).toThrow();
    expect(formatSerializedFractionFa({ n: '0', d: '1' })).toBe('۰');
    expect(formatSerializedFractionFa({ n: '1', d: '1' })).toBe('۱');
    expect(formatSerializedFractionFa({ n: '5', d: '12' })).toBe('۵/۱۲');
    expect(formatBigIntGroupedFa('1250000000')).toBe('۱٬۲۵۰٬۰۰۰٬۰۰۰');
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
    expect(findShare(surplusMotherBlocked, 'daughters')).toBe('17/32');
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

describe('20 hard & exceptional cases (Iranian Civil Code)', () => {
  it('01. Art 914 deficit: husband + father + mother + 4 daughters', () => {
    const res = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'female',
        spouseCount: 1,
        activeClass: 'class1',
        class1: { fatherAlive: true, motherAlive: true, daughters: 4 },
      }),
    );
    expectTotalOne(res);
    expect(findShare(res, 'husband')).toBe('1/4');
    expect(findShare(res, 'father')).toBe('1/6');
    expect(findShare(res, 'mother')).toBe('1/6');
    expect(findShare(res, 'daughters')).toBe('5/12');
    expect(res.rows.find((r) => r.key === 'daughters')?.perPersonShare).toEqual({
      n: '5',
      d: '48',
    });
    expect(res.warnings.some((w) => w.id === 'class1-deficit')).toBe(true);
  });

  it('02. Art 914 deficit with mother block: husband + father + blocked mother + 1 daughter', () => {
    const res = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'female',
        spouseCount: 1,
        activeClass: 'class1',
        class1: { fatherAlive: true, motherAlive: true, motherBlocked: true, daughters: 1 },
      }),
    );
    expectTotalOne(res);
    expect(findShare(res, 'husband')).toBe('1/4');
    expect(findShare(res, 'father')).toBe('1/6');
    expect(findShare(res, 'mother')).toBe('1/6');
    expect(findShare(res, 'daughters')).toBe('5/12');
  });

  it('03. Art 908 surplus return: unblocked mother + 1 daughter (no father, no spouse)', () => {
    const res = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'male',
        spouseCount: 0,
        activeClass: 'class1',
        class1: { fatherAlive: false, motherAlive: true, motherBlocked: false, daughters: 1 },
      }),
    );
    expectTotalOne(res);
    expect(findShare(res, 'mother')).toBe('1/4');
    expect(findShare(res, 'daughters')).toBe('3/4');
  });

  it('04. Art 892(b)(2) & 909: motherBlocked flag is ignored when father is deceased', () => {
    const res = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'male',
        spouseCount: 0,
        activeClass: 'class1',
        class1: { fatherAlive: false, motherAlive: true, motherBlocked: true, daughters: 2 },
      }),
    );
    expectTotalOne(res);
    expect(findShare(res, 'mother')).toBe('1/5');
    expect(findShare(res, 'daughters')).toBe('4/5');
    expect(res.rows.find((r) => r.key === 'daughters')?.perPersonShare).toEqual({
      n: '2',
      d: '5',
    });
  });

  it('05. Art 914 & 942: 3 wives + father + mother + 2 daughters triggers deficit on daughters', () => {
    const res = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'male',
        spouseCount: 3,
        activeClass: 'class1',
        class1: { fatherAlive: true, motherAlive: true, daughters: 2 },
      }),
    );
    expectTotalOne(res);
    expect(findShare(res, 'wife')).toBe('1/8');
    expect(res.rows.find((r) => r.key === 'wife')?.perPersonShare).toEqual({
      n: '1',
      d: '24',
    });
    expect(findShare(res, 'father')).toBe('1/6');
    expect(findShare(res, 'mother')).toBe('1/6');
    expect(findShare(res, 'daughters')).toBe('13/24');
    expect(res.rows.find((r) => r.key === 'daughters')?.perPersonShare).toEqual({
      n: '13',
      d: '48',
    });
  });

  it('06. Art 905 & 908 surplus return excluding wives: 2 wives + father + unblocked mother + 1 daughter', () => {
    const res = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'male',
        spouseCount: 2,
        activeClass: 'class1',
        class1: { fatherAlive: true, motherAlive: true, motherBlocked: false, daughters: 1 },
      }),
    );
    expectTotalOne(res);
    expect(findShare(res, 'wife')).toBe('1/8');
    expect(res.rows.find((r) => r.key === 'wife')?.perPersonShare).toEqual({
      n: '1',
      d: '16',
    });
    expect(findShare(res, 'father')).toBe('7/40');
    expect(findShare(res, 'mother')).toBe('7/40');
    expect(findShare(res, 'daughters')).toBe('21/40');
  });

  it('07. Art 892 & 908: 2 wives + father + blocked mother + 1 daughter (mother gets no surplus)', () => {
    const res = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'male',
        spouseCount: 2,
        activeClass: 'class1',
        class1: { fatherAlive: true, motherAlive: true, motherBlocked: true, daughters: 1 },
      }),
    );
    expectTotalOne(res);
    expect(findShare(res, 'wife')).toBe('1/8');
    expect(findShare(res, 'mother')).toBe('1/6');
    expect(findShare(res, 'father')).toBe('17/96');
    expect(findShare(res, 'daughters')).toBe('17/32');
  });

  it('08. Art 906 & 942: 4 wives + father + blocked mother (no descendants)', () => {
    const res = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'male',
        spouseCount: 4,
        activeClass: 'class1',
        class1: { fatherAlive: true, motherAlive: true, motherBlocked: true },
      }),
    );
    expectTotalOne(res);
    expect(findShare(res, 'wife')).toBe('1/4');
    expect(res.rows.find((r) => r.key === 'wife')?.perPersonShare).toEqual({
      n: '1',
      d: '16',
    });
    expect(findShare(res, 'mother')).toBe('1/6');
    expect(findShare(res, 'father')).toBe('7/12');
  });

  it('09. Art 911: deceased son branch (2 granddaughters only) prevents Art 914 deficit', () => {
    const res = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'female',
        spouseCount: 1,
        activeClass: 'class1',
        class1: {
          fatherAlive: true,
          motherAlive: true,
          useGrandchildren: true,
          grandchildBranches: [
            { id: 's1', parentGender: 'son', sons: 0, daughters: 2 },
            { id: 'd1', parentGender: 'daughter', sons: 1, daughters: 1 },
          ],
        },
      }),
    );
    expectTotalOne(res);
    expect(findShare(res, 'husband')).toBe('1/4');
    expect(findShare(res, 'father')).toBe('1/6');
    expect(findShare(res, 'mother')).toBe('1/6');
    expect(findShare(res, 'gc-s1-daughters')).toBe('5/18');
    expect(res.rows.find((r) => r.key === 'gc-s1-daughters')?.perPersonShare).toEqual({
      n: '5',
      d: '36',
    });
    expect(findShare(res, 'gc-d1-sons')).toBe('5/54');
    expect(findShare(res, 'gc-d1-daughters')).toBe('5/108');
  });

  it('10. Art 911 & 914: 2 deceased daughter branches only + parents + husband triggers deficit', () => {
    const res = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'female',
        spouseCount: 1,
        activeClass: 'class1',
        class1: {
          fatherAlive: true,
          motherAlive: true,
          useGrandchildren: true,
          grandchildBranches: [
            { id: 'd1', parentGender: 'daughter', sons: 1, daughters: 1 },
            { id: 'd2', parentGender: 'daughter', sons: 2, daughters: 0 },
          ],
        },
      }),
    );
    expectTotalOne(res);
    expect(findShare(res, 'husband')).toBe('1/4');
    expect(findShare(res, 'father')).toBe('1/6');
    expect(findShare(res, 'mother')).toBe('1/6');
    expect(findShare(res, 'gc-d1-sons')).toBe('5/36');
    expect(findShare(res, 'gc-d1-daughters')).toBe('5/72');
    expect(findShare(res, 'gc-d2-sons')).toBe('5/24');
    expect(res.rows.find((r) => r.key === 'gc-d2-sons')?.perPersonShare).toEqual({
      n: '5',
      d: '48',
    });
    expect(res.warnings.some((w) => w.id === 'class1-deficit')).toBe(true);
  });

  it('11. Art 910: direct children block grandchildren completely', () => {
    const res = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'male',
        spouseCount: 0,
        activeClass: 'class1',
        class1: {
          sons: 1,
          daughters: 1,
          useGrandchildren: true,
          grandchildBranches: [
            { id: 'gc1', parentGender: 'son', sons: 2, daughters: 1 },
          ],
        },
      }),
    );
    expectTotalOne(res);
    expect(findShare(res, 'sons')).toBe('2/3');
    expect(findShare(res, 'daughters')).toBe('1/3');
    expect(res.rows.some((r) => r.key.startsWith('gc-'))).toBe(false);
  });

  it('12. Art 918, 924 & 927: all 4 grandparents + full + blocked abi + 2 maternal sibs + husband', () => {
    const res = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'female',
        spouseCount: 1,
        activeClass: 'class2',
        class2: {
          hasGrandparents: true,
          paternalGrandfathers: 1,
          paternalGrandmothers: 1,
          maternalGrandfathers: 1,
          maternalGrandmothers: 1,
          hasSiblings: true,
          fullBrothers: 1,
          fullSisters: 1,
          paternalBrothers: 2,
          maternalBrothers: 1,
          maternalSisters: 1,
        },
      }),
    );
    expectTotalOne(res);
    expect(findShare(res, 'husband')).toBe('1/2');
    expect(findShare(res, 'c2-mat-gf')).toBe('1/12');
    expect(findShare(res, 'c2-mat-gm')).toBe('1/12');
    expect(findShare(res, 'c2-mat-b')).toBe('1/12');
    expect(findShare(res, 'c2-mat-s')).toBe('1/12');
    expect(findShare(res, 'c2-pat-gf')).toBe('1/18');
    expect(findShare(res, 'c2-pat-gm')).toBe('1/36');
    expect(findShare(res, 'c2-full-b')).toBe('1/18');
    expect(findShare(res, 'c2-full-s')).toBe('1/36');
    expect(res.rows.some((r) => r.key === 'c2-pat-b')).toBe(false);
  });

  it('13. Art 924 & 927 exception: single maternal sister (no maternal GP) + paternal GP + husband', () => {
    const res = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'female',
        spouseCount: 1,
        activeClass: 'class2',
        class2: {
          hasGrandparents: true,
          paternalGrandfathers: 1,
          hasSiblings: true,
          maternalSisters: 1,
        },
      }),
    );
    expectTotalOne(res);
    expect(findShare(res, 'husband')).toBe('1/2');
    expect(findShare(res, 'c2-mat-s')).toBe('1/6');
    expect(findShare(res, 'c2-pat-gf')).toBe('1/3');
  });

  it('14. Art 918 & 925: sibling children branches with full blocking abi + maternal equality + wife', () => {
    const res = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'male',
        spouseCount: 1,
        activeClass: 'class2',
        class2: {
          hasGrandparents: false,
          hasSiblings: false,
          useSiblingChildren: true,
          siblingChildBranches: [
            { id: 'b1', relation: 'full', parentGender: 'male', sons: 1, daughters: 1 },
            { id: 'b2', relation: 'paternal', parentGender: 'male', sons: 2, daughters: 0 },
            { id: 'b3', relation: 'maternal', parentGender: 'female', sons: 1, daughters: 1 },
          ],
        },
      }),
    );
    expectTotalOne(res);
    expect(findShare(res, 'wife')).toBe('1/4');
    expect(findShare(res, 'c2-mat-br-b3-sons')).toBe('1/12');
    expect(findShare(res, 'c2-mat-br-b3-daughters')).toBe('1/12');
    expect(findShare(res, 'c2-pat-br-b1-sons')).toBe('7/18');
    expect(findShare(res, 'c2-pat-br-b1-daughters')).toBe('7/36');
    expect(res.rows.some((r) => r.key.includes('b2'))).toBe(false);
  });

  it('15. Art 905 & 927: only maternal siblings + wife returns all surplus equally to maternal sibs', () => {
    const res = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'male',
        spouseCount: 1,
        activeClass: 'class2',
        class2: {
          hasGrandparents: false,
          hasSiblings: true,
          maternalBrothers: 1,
          maternalSisters: 1,
        },
      }),
    );
    expectTotalOne(res);
    expect(findShare(res, 'wife')).toBe('1/4');
    expect(findShare(res, 'c2-mat-b')).toBe('3/8');
    expect(findShare(res, 'c2-mat-s')).toBe('3/8');
  });

  it('16. Art 905 & 927: single maternal sister + husband (husband stays 1/2, sister gets surplus)', () => {
    const res = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'female',
        spouseCount: 1,
        activeClass: 'class2',
        class2: {
          hasGrandparents: false,
          hasSiblings: true,
          maternalSisters: 1,
        },
      }),
    );
    expectTotalOne(res);
    expect(findShare(res, 'husband')).toBe('1/2');
    expect(findShare(res, 'c2-mat-s')).toBe('1/2');
  });

  it('17. Art 930, 932, 934, 935 & 938: mixed paternal & maternal uncles (all blocked abi) + wife', () => {
    const res = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'male',
        spouseCount: 1,
        activeClass: 'class3',
        class3: {
          hasPaternalUncles: true,
          paternalFullMales: 1,
          paternalFullFemales: 1,
          paternalAbiMales: 2,
          paternalAmiFemales: 1,
          hasMaternalUncles: true,
          maternalFullFemales: 1,
          maternalAbiMales: 1,
          maternalAmiMales: 1,
          maternalAmiFemales: 1,
        },
      }),
    );
    expectTotalOne(res);
    expect(findShare(res, 'wife')).toBe('1/4');
    expect(findShare(res, 'c3-mat-ami-m')).toBe('1/18');
    expect(findShare(res, 'c3-mat-ami-f')).toBe('1/18');
    expect(findShare(res, 'c3-mat-full-f')).toBe('2/9');
    expect(findShare(res, 'c3-pat-ami-f')).toBe('5/72');
    expect(findShare(res, 'c3-pat-full-m')).toBe('25/108');
    expect(findShare(res, 'c3-pat-full-f')).toBe('25/216');
    expect(res.rows.some((r) => r.key === 'c3-pat-abi-m')).toBe(false);
    expect(res.rows.some((r) => r.key === 'c3-mat-abi-m')).toBe(false);
  });

  it('18. Art 936 boundary: fires with lone paternal abi uncle + husband, NOT when a maternal aunt exists', () => {
    const fires = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'female',
        spouseCount: 1,
        activeClass: 'class3',
        class3: {
          hasPaternalUncles: true,
          paternalAbiMales: 1,
          article936FullMaleCousin: true,
        },
      }),
    );
    expectTotalOne(fires);
    expect(findShare(fires, 'husband')).toBe('1/2');
    expect(findShare(fires, 'c3-art936-cousin')).toBe('1/2');
    expect(fires.rows.some((r) => r.key === 'c3-pat-abi-m')).toBe(false);

    const doesNotFire = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'female',
        spouseCount: 1,
        activeClass: 'class3',
        class3: {
          hasPaternalUncles: true,
          paternalAbiMales: 1,
          hasMaternalUncles: true,
          maternalAmiFemales: 1,
          article936FullMaleCousin: true,
        },
      }),
    );
    expectTotalOne(doesNotFire);
    expect(findShare(doesNotFire, 'husband')).toBe('1/2');
    expect(findShare(doesNotFire, 'c3-mat-ami-f')).toBe('1/3');
    expect(findShare(doesNotFire, 'c3-pat-abi-m')).toBe('1/6');
    expect(doesNotFire.rows.some((r) => r.key === 'c3-art936-cousin')).toBe(false);
  });

  it('19. Art 931: paternal ami uncles and aunts split strictly equally', () => {
    const res = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'male',
        spouseCount: 0,
        activeClass: 'class3',
        class3: {
          hasPaternalUncles: true,
          paternalAmiMales: 2,
          paternalAmiFemales: 1,
        },
      }),
    );
    expectTotalOne(res);
    expect(findShare(res, 'c3-pat-ami-m')).toBe('2/3');
    expect(findShare(res, 'c3-pat-ami-f')).toBe('1/3');
    expect(res.rows.find((r) => r.key === 'c3-pat-ami-m')?.perPersonShare).toEqual({
      n: '1',
      d: '3',
    });
  });

  it('20. Art 930, 937, 946 & 869: Class 3 child branches + wife + large BigInt estate + will cap', () => {
    const res = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'male',
        spouseCount: 1,
        activeClass: 'class3',
        class3: {
          hasPaternalUncles: false,
          hasMaternalUncles: false,
          useChildren: true,
          childBranches: [
            { id: 'p1', tier: 'paternal', relation: 'full', parentGender: 'male', sons: 1, daughters: 1 },
            { id: 'p2', tier: 'paternal', relation: 'paternal', parentGender: 'male', sons: 2, daughters: 0 },
            { id: 'm1', tier: 'maternal', relation: 'full', parentGender: 'female', sons: 1, daughters: 1 },
          ],
        },
        estate: {
          enabled: true,
          movableToman: '10000000000',
          immovableToman: '50000000000',
          debtsToman: '12000000000',
          willToman: '20000000000',
          willApprovedByHeirs: false,
        },
      }),
    );
    expectTotalOne(res);
    expect(findShare(res, 'wife')).toBe('1/4');
    expect(findShare(res, 'c3-mat-nonami-br-m1-sons')).toBe('1/6');
    expect(findShare(res, 'c3-mat-nonami-br-m1-daughters')).toBe('1/6');
    expect(findShare(res, 'c3-pat-nonami-br-p1-sons')).toBe('5/18');
    expect(findShare(res, 'c3-pat-nonami-br-p1-daughters')).toBe('5/36');
    expect(res.rows.some((r) => r.key.includes('p2'))).toBe(false);

    expect(res.estateSummary?.effectiveWillToman).toBe('16000000000');
    expect(res.estateSummary?.netToman).toBe('32000000000');
    expect(res.warnings.some((w) => w.id === 'will-exceeds-third')).toBe(true);

    const wifeRow = res.rows.find((r) => r.key === 'wife');
    expect(wifeRow?.totalAmountToman).toBe('8000000000');
    expect(
      BigInt(wifeRow?.movableAmountToman ?? '0') + BigInt(wifeRow?.immovableAmountToman ?? '0'),
    ).toBe(8000000000n);
    expect(res.warnings.some((w) => w.id === 'class3-pat-branch-abi-blocked')).toBe(true);
    expect(res.warnings.some((w) => w.id === 'estate-pro-rata')).toBe(true);
  });
});

describe('Boundary, citation, fallback & estate edge cases', () => {
  it('21. Art 922 literal rule without spouse or grandparents cites Art 922 only', () => {
    const oneFull = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'male',
        spouseCount: 0,
        activeClass: 'class2',
        class2: { hasGrandparents: false, hasSiblings: true, fullSisters: 1, maternalBrothers: 1 },
      }),
    );
    expectTotalOne(oneFull);
    expect(findShare(oneFull, 'c2-mat-b')).toBe('1/6');
    expect(findShare(oneFull, 'c2-full-s')).toBe('5/6');
    expect(oneFull.rows.find((r) => r.key === 'c2-mat-b')?.reason).toContain('ماده ۹۲۲');
    expect(oneFull.rows.find((r) => r.key === 'c2-mat-b')?.reason).not.toContain('۹۲۴');

    const twoFull = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'male',
        spouseCount: 0,
        activeClass: 'class2',
        class2: { hasGrandparents: false, hasSiblings: true, fullSisters: 2, maternalBrothers: 1 },
      }),
    );
    expectTotalOne(twoFull);
    expect(findShare(twoFull, 'c2-mat-b')).toBe('1/6');
    expect(findShare(twoFull, 'c2-full-s')).toBe('5/6');
  });

  it('22. Art 927 spouse deficit on full sister(s) without brothers or grandparents', () => {
    const twoSisters = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'female',
        spouseCount: 1,
        activeClass: 'class2',
        class2: { hasGrandparents: false, hasSiblings: true, fullSisters: 2, maternalBrothers: 2 },
      }),
    );
    expectTotalOne(twoSisters);
    expect(findShare(twoSisters, 'husband')).toBe('1/2');
    expect(findShare(twoSisters, 'c2-mat-b')).toBe('1/3');
    expect(findShare(twoSisters, 'c2-full-s')).toBe('1/6');

    const oneSister = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'female',
        spouseCount: 1,
        activeClass: 'class2',
        class2: { hasGrandparents: false, hasSiblings: true, fullSisters: 1, maternalBrothers: 1 },
      }),
    );
    expectTotalOne(oneSister);
    expect(findShare(oneSister, 'husband')).toBe('1/2');
    expect(findShare(oneSister, 'c2-mat-b')).toBe('1/6');
    expect(findShare(oneSister, 'c2-full-s')).toBe('1/3');
  });

  it('23. Art 924 single maternal grandparent gets 1/3 (not 1/6) and Art 923 with spouse', () => {
    const singleMatGp = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'male',
        spouseCount: 0,
        activeClass: 'class2',
        class2: {
          hasGrandparents: true,
          maternalGrandfathers: 1,
          paternalGrandfathers: 1,
          hasSiblings: false,
        },
      }),
    );
    expectTotalOne(singleMatGp);
    expect(findShare(singleMatGp, 'c2-mat-gf')).toBe('1/3');
    expect(findShare(singleMatGp, 'c2-pat-gf')).toBe('2/3');

    const withHusband = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'female',
        spouseCount: 1,
        activeClass: 'class2',
        class2: {
          hasGrandparents: true,
          maternalGrandfathers: 1,
          paternalGrandfathers: 1,
          hasSiblings: false,
        },
      }),
    );
    expectTotalOne(withHusband);
    expect(findShare(withHusband, 'husband')).toBe('1/2');
    expect(findShare(withHusband, 'c2-mat-gf')).toBe('1/3');
    expect(findShare(withHusband, 'c2-pat-gf')).toBe('1/6');
    expect(withHusband.rows.find((r) => r.key === 'c2-mat-gf')?.reason).toContain('ماده ۹۲۳');
  });

  it('24. Art 932 & 934 single-tier Class 3 with spouse and Art 930 maternal branch block warning', () => {
    const matOnlyWithHusband = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'female',
        spouseCount: 1,
        activeClass: 'class3',
        class3: {
          hasMaternalUncles: true,
          maternalAmiMales: 1,
          maternalFullMales: 1,
        },
      }),
    );
    expectTotalOne(matOnlyWithHusband);
    expect(findShare(matOnlyWithHusband, 'husband')).toBe('1/2');
    expect(findShare(matOnlyWithHusband, 'c3-mat-ami-m')).toBe('1/12');
    expect(findShare(matOnlyWithHusband, 'c3-mat-full-m')).toBe('5/12');

    const patOnlyWithWife = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'male',
        spouseCount: 1,
        activeClass: 'class3',
        class3: {
          hasPaternalUncles: true,
          paternalAmiMales: 1,
          paternalFullMales: 1,
        },
      }),
    );
    expectTotalOne(patOnlyWithWife);
    expect(findShare(patOnlyWithWife, 'wife')).toBe('1/4');
    expect(findShare(patOnlyWithWife, 'c3-pat-ami-m')).toBe('1/8');
    expect(findShare(patOnlyWithWife, 'c3-pat-full-m')).toBe('5/8');

    const matBranchBlock = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'male',
        spouseCount: 0,
        activeClass: 'class3',
        class3: {
          useChildren: true,
          childBranches: [
            { id: 'm1', tier: 'maternal', relation: 'full', parentGender: 'male', sons: 1, daughters: 0 },
            { id: 'm2', tier: 'maternal', relation: 'paternal', parentGender: 'male', sons: 1, daughters: 0 },
          ],
        },
      }),
    );
    expectTotalOne(matBranchBlock);
    expect(findShare(matBranchBlock, 'c3-mat-nonami-br-m1-sons')).toBe('1/1');
    expect(matBranchBlock.rows.some((r) => r.key.includes('m2'))).toBe(false);
    expect(matBranchBlock.warnings.some((w) => w.id === 'class3-mat-branch-abi-blocked')).toBe(true);
  });

  it('25. Art 936 negative & multi-wife boundaries', () => {
    const withAbiAunt = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'male',
        spouseCount: 0,
        activeClass: 'class3',
        class3: {
          hasPaternalUncles: true,
          paternalAbiMales: 1,
          paternalAbiFemales: 1,
          article936FullMaleCousin: true,
        },
      }),
    );
    expectTotalOne(withAbiAunt);
    expect(withAbiAunt.rows.some((r) => r.key === 'c3-art936-cousin')).toBe(false);
    expect(findShare(withAbiAunt, 'c3-pat-abi-m')).toBe('2/3');
    expect(findShare(withAbiAunt, 'c3-pat-abi-f')).toBe('1/3');

    const withFullUncle = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'male',
        spouseCount: 0,
        activeClass: 'class3',
        class3: {
          hasPaternalUncles: true,
          paternalFullMales: 1,
          article936FullMaleCousin: true,
        },
      }),
    );
    expectTotalOne(withFullUncle);
    expect(withFullUncle.rows.some((r) => r.key === 'c3-art936-cousin')).toBe(false);
    expect(findShare(withFullUncle, 'c3-pat-full-m')).toBe('1/1');

    const withTwoWives = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'male',
        spouseCount: 2,
        activeClass: 'class3',
        class3: {
          hasPaternalUncles: true,
          paternalAbiMales: 1,
          article936FullMaleCousin: true,
        },
      }),
    );
    expectTotalOne(withTwoWives);
    expect(findShare(withTwoWives, 'wife')).toBe('1/4');
    expect(findShare(withTwoWives, 'c3-art936-cousin')).toBe('3/4');
  });

  it('26. Art 908/909 single parent, accurate Art 909 citations, and blocked mother with granddaughter', () => {
    const fatherTwoDaughtersHusband = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'female',
        spouseCount: 1,
        activeClass: 'class1',
        class1: { fatherAlive: true, motherAlive: false, daughters: 2 },
      }),
    );
    expectTotalOne(fatherTwoDaughtersHusband);
    expect(findShare(fatherTwoDaughtersHusband, 'husband')).toBe('1/4');
    expect(findShare(fatherTwoDaughtersHusband, 'father')).toBe('1/6');
    expect(findShare(fatherTwoDaughtersHusband, 'daughters')).toBe('7/12');
    expect(fatherTwoDaughtersHusband.rows.find((r) => r.key === 'father')?.reason).toContain('ماده ۹۰۹');

    const blockedMotherWithGranddaughter = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'male',
        spouseCount: 0,
        activeClass: 'class1',
        class1: {
          fatherAlive: true,
          motherAlive: true,
          motherBlocked: true,
          useGrandchildren: true,
          grandchildBranches: [{ id: 'd1', parentGender: 'daughter', sons: 0, daughters: 1 }],
        },
      }),
    );
    expectTotalOne(blockedMotherWithGranddaughter);
    expect(findShare(blockedMotherWithGranddaughter, 'mother')).toBe('1/6');
    expect(findShare(blockedMotherWithGranddaughter, 'father')).toBe('5/24');
    expect(findShare(blockedMotherWithGranddaughter, 'gc-d1-daughters')).toBe('5/8');
  });

  it('27. Estate boundaries: approved will, debts >= gross, immovable-only, gross = 0, and rounding residual', () => {
    const approvedWill = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'male',
        spouseCount: 0,
        activeClass: 'class1',
        class1: { sons: 1 },
        estate: {
          enabled: true,
          movableToman: '600000000',
          immovableToman: '0',
          debtsToman: '0',
          willToman: '400000000',
          willApprovedByHeirs: true,
        },
      }),
    );
    expect(approvedWill.estateSummary?.effectiveWillToman).toBe('400000000');
    expect(approvedWill.estateSummary?.netToman).toBe('200000000');
    expect(approvedWill.warnings.some((w) => w.id === 'will-exceeds-third')).toBe(false);

    const willExceedsNet = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'male',
        spouseCount: 0,
        activeClass: 'class1',
        class1: { sons: 1 },
        estate: {
          enabled: true,
          movableToman: '100',
          immovableToman: '0',
          debtsToman: '20',
          willToman: '500',
          willApprovedByHeirs: true,
        },
      }),
    );
    expect(willExceedsNet.estateSummary?.effectiveWillToman).toBe('80');
    expect(willExceedsNet.estateSummary?.netToman).toBe('0');

    const debtsExceedGross = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'male',
        spouseCount: 1,
        activeClass: 'class1',
        class1: { sons: 1 },
        estate: {
          enabled: true,
          movableToman: '100000',
          immovableToman: '0',
          debtsToman: '200000',
        },
      }),
    );
    expect(debtsExceedGross.estateSummary?.netToman).toBe('0');
    expect(debtsExceedGross.rows.every((r) => r.totalAmountToman === '0')).toBe(true);

    const immovableOnlyWife = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'male',
        spouseCount: 1,
        activeClass: 'class1',
        class1: { sons: 1 },
        estate: {
          enabled: true,
          movableToman: '0',
          immovableToman: '800000000',
        },
      }),
    );
    const wifeRow = immovableOnlyWife.rows.find((r) => r.key === 'wife');
    expect(wifeRow?.movableAmountToman).toBe('0');
    expect(wifeRow?.immovableAmountToman).toBe('100000000');

    const zeroGross = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'male',
        spouseCount: 1,
        activeClass: 'class1',
        class1: { sons: 1 },
        estate: { enabled: true, movableToman: '0', immovableToman: '0' },
      }),
    );
    expect(zeroGross.estateSummary).toBeNull();
    expect(zeroGross.warnings.some((w) => w.id === 'estate-empty-value')).toBe(true);

    const perPersonRounding = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'male',
        spouseCount: 0,
        activeClass: 'class1',
        class1: { daughters: 3 },
        estate: { enabled: true, movableToman: '100', immovableToman: '0' },
      }),
    );
    expect(perPersonRounding.warnings.some((w) => w.id === 'estate-rounding-note')).toBe(true);

    const rowSumRounding = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'male',
        spouseCount: 0,
        activeClass: 'class1',
        class1: { motherAlive: true, sons: 1, daughters: 1 },
        estate: { enabled: true, movableToman: '100', immovableToman: '0' },
      }),
    );
    expect(rowSumRounding.warnings.some((w) => w.id === 'estate-rounding-note')).toBe(true);
  });

  it('28. Empty state, fallback to spouse_only, special flags, and tailored callouts', () => {
    const emptyRes = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'male',
        spouseCount: 0,
        activeClass: 'class1',
      }),
    );
    expect(emptyRes.status).toBe('empty');

    const fallbackSoleWife = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'male',
        spouseCount: 1,
        activeClass: 'class1',
      }),
    );
    expect(fallbackSoleWife.activeClass).toBe('spouse_only');
    expect(fallbackSoleWife.warnings.some((w) => w.id === 'fallback-spouse-only')).toBe(true);
    expect(fallbackSoleWife.hasHighIntentFlag).toBe(true);
    expect(fallbackSoleWife.calloutTitle).toContain('۳/۴');

    const flagged = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'female',
        spouseCount: 0,
        activeClass: 'class1',
        class1: { sons: 1 },
        flags: { hasPregnancy: true, hasAbsentHeir: true, hasDispute: true },
      }),
    );
    expect(flagged.warnings.some((w) => w.id === 'flag-pregnancy')).toBe(true);
    expect(flagged.warnings.some((w) => w.id === 'flag-absent')).toBe(true);
    expect(flagged.hasHighIntentFlag).toBe(true);
    expect(flagged.calloutTitle).toContain('اختلاف');

    const willExceededCallout = calculateInheritance(
      InheritanceInputSchema.parse({
        deceasedGender: 'male',
        spouseCount: 0,
        activeClass: 'class1',
        class1: { sons: 1 },
        estate: {
          enabled: true,
          movableToman: '900000000',
          willToman: '500000000',
          willApprovedByHeirs: false,
        },
      }),
    );
    expect(willExceededCallout.hasHighIntentFlag).toBe(true);
    expect(willExceededCallout.calloutTitle).toContain('وصیت');
  });
});
