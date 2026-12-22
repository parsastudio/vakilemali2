import { describe, expect, it } from 'vitest';
import {
  formatToolReviewDate,
  getAvailableToolCategories,
  getLiveTools,
  getRelatedTools,
  getToolBySlug,
  getUpcomingTools,
} from '~/core/tools/registry';
import {
  buildToolBreadcrumbJsonLd,
  buildToolsHubBreadcrumbJsonLd,
  buildToolWebApplicationJsonLd,
} from '~/core/tools/schemaOrg';
import {
  ToolFaqItemSchema,
  ToolFormulaSectionSchema,
  ToolMetaSchema,
  ToolMistakeItemSchema,
} from '~/domain/tools';

describe('core/tools/registry & schemaOrg', () => {
  const sampleTools = [
    ToolMetaSchema.parse({
      slug: 'inheritance',
      path: '/tools/inheritance',
      title: 'محاسبه آنلاین سهم‌الارث طبق قانون ایران',
      shortTitle: 'محاسبه سهم‌الارث',
      description: 'محاسبه دقیق سهم وراث با نمایش مستند قانونی هر سهم و بررسی شرایط تقسیم ترکه.',
      category: 'inheritance',
      status: 'live',
      iconName: 'scale',
      legalBasis: 'مواد ۸۶۲ تا ۹۴۹ قانون مدنی',
      lastReviewedIso: '2026-12-20',
      estimatedMinutes: 3,
    }),
    ToolMetaSchema.parse({
      slug: 'delay-damages',
      path: '/tools/delay-damages',
      title: 'محاسبه خسارت تاخیر تادیه چک و سفته',
      shortTitle: 'خسارت تاخیر تادیه',
      description: 'محاسبه خسارت تاخیر تادیه بر اساس شاخص بانک مرکزی برای چک و دیون مالی.',
      category: 'financial',
      status: 'coming_soon',
      iconName: 'calculator',
      legalBasis: 'ماده ۵۲۲ قانون آیین دادرسی مدنی',
      lastReviewedIso: '2026-12-21',
      estimatedMinutes: 2,
    }),
  ];

  const siteConfig = {
    siteUrl: 'https://vakilemali.com',
    siteName: 'وکیل مالی',
    lawyerName: 'مرضیه توانگر',
    lawyerPhone: '09002450090',
  };

  it('filters live, upcoming, lookup, related tools, and unique categories cleanly', () => {
    expect(getLiveTools(sampleTools)).toHaveLength(1);
    expect(getUpcomingTools(sampleTools)).toHaveLength(1);
    expect(getToolBySlug('INHERITANCE', sampleTools)?.path).toBe('/tools/inheritance');
    expect(getToolBySlug('unknown', sampleTools)).toBeNull();
    expect(getRelatedTools('inheritance', 3, sampleTools)).toHaveLength(0);
    expect(getAvailableToolCategories(sampleTools)).toEqual(['inheritance', 'financial']);
    expect(formatToolReviewDate('2026-12-20')).toBe('2026-12-20T12:00:00.000Z');
  });

  it('validates tool content section schemas and rejects malformed paths', () => {
    expect(
      ToolMetaSchema.safeParse({
        ...sampleTools[0]!,
        path: '/invalid-path',
      }).success,
    ).toBe(false);

    expect(
      ToolFormulaSectionSchema.safeParse({
        title: 'فرمول تقسیم ارث',
        summary: 'ابتدا دیون و مهریه از ترکه کسر و سپس بر اساس طبقه تقسیم انجام می‌شود.',
        legalCitation: 'مواد ۸۶۲ تا ۹۴۹ قانون مدنی',
      }).success,
    ).toBe(true);

    expect(
      ToolMistakeItemSchema.safeParse({
        title: 'تقسیم پیش از پرداخت دیون متوفی',
        description: 'قبل از پرداخت مهریه و بدهی‌ها هیچ مالی قابل تقسیم قطعی نیست.',
        articleSlug: 'ERS-guide',
        articleLabel: 'راهنمای کامل ارث',
      }).success,
    ).toBe(true);

    expect(
      ToolFaqItemSchema.safeParse({
        question: 'آیا این محاسبه دقیق و مستند است؟',
        answer: 'بله، محاسبات بر اساس مواد صریح قانون مدنی انجام و توضیح داده می‌شوند.',
      }).success,
    ).toBe(true);
  });

  it('generates valid BreadcrumbList and WebApplication JSON-LD for tools', () => {
    const hubCrumb = buildToolsHubBreadcrumbJsonLd(siteConfig);
    expect(hubCrumb['@type']).toBe('BreadcrumbList');

    const toolCrumb = buildToolBreadcrumbJsonLd(sampleTools[0]!, siteConfig);
    expect(toolCrumb['@type']).toBe('BreadcrumbList');

    const webApp = buildToolWebApplicationJsonLd(sampleTools[0]!, siteConfig);
    expect(webApp['@type']).toBe('WebApplication');
    expect(webApp.name).toBe('محاسبه آنلاین سهم‌الارث طبق قانون ایران');
    expect(webApp.url).toBe('https://vakilemali.com/tools/inheritance');
  });
});
