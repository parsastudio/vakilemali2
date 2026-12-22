<script setup lang="ts">
import {
  INHERITANCE_FAQS,
  INHERITANCE_FORMULA_SECTION,
  INHERITANCE_MISTAKES,
  INHERITANCE_REFERENCE_ROWS,
  INHERITANCE_TOOL_META,
} from '~/core/tools/inheritanceContent';
import type { ContactSubject } from '~/domain/contact';

definePageMeta({
  middleware: 'tool-preview',
});

const toolPage = useToolPage({
  meta: INHERITANCE_TOOL_META,
  relatedCategorySlug: 'ers',
});

const clipboard = useKeyedClipboard();
const triageInitialMessage = ref('');

function handleCopySummary(summaryText: string): void {
  clipboard.copyValue(summaryText, 'summary');
  toolPage.analytics.trackCtaIntent('contact_link_click', 'tool_page');
}

function handleOpenTriage(summaryText = ''): void {
  triageInitialMessage.value = summaryText;
  toolPage.openTriage();
}

async function handleTriageSubmit(payload: {
  name: string;
  phone: string;
  subject: ContactSubject;
  message: string;
}): Promise<void> {
  await toolPage.inquiry.submitInquiry({
    ...payload,
    placement: 'tool_page',
  });
}
</script>

<template>
  <div>
    <ToolsToolShell
      :meta="INHERITANCE_TOOL_META"
      :cta-copy="toolPage.ctaCopy.value"
      :current-path="toolPage.currentPath.value"
      :phone-number="toolPage.config.public.lawyerPhone"
      :eitaa-id="toolPage.config.public.eitaaId"
      :lawyer-name="toolPage.config.public.lawyerName"
      :formula="INHERITANCE_FORMULA_SECTION"
      :mistakes="INHERITANCE_MISTAKES"
      :faqs="INHERITANCE_FAQS"
      :related-articles="toolPage.relatedArticles.value"
      :is-related-loading="toolPage.isRelatedLoading.value"
      :related-error="toolPage.relatedError.value"
      :other-tools="toolPage.otherTools.value"
      @open-triage="handleOpenTriage"
      @track-cta="toolPage.analytics.trackCta"
      @track-intent="toolPage.analytics.trackCtaIntent"
      @retry-related="toolPage.refreshRelatedPosts"
    >
      <ToolsInheritanceCalculator
        :copied-summary="clipboard.isCopied('summary')"
        :site-name="toolPage.config.public.siteName"
        :lawyer-name="toolPage.config.public.lawyerName"
        :lawyer-phone="toolPage.config.public.lawyerPhone"
        :site-url="toolPage.config.public.siteUrl"
        @copy-summary="handleCopySummary"
        @open-triage="handleOpenTriage"
      />

      <template #formula>
        <div class="table-scroll-wrapper">
          <table>
            <thead>
              <tr>
                <th>گروه وراث</th>
                <th>شرط</th>
                <th>سهم قانونی</th>
                <th>توضیح / مستند</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in INHERITANCE_REFERENCE_ROWS" :key="row.group">
                <td class="font-bold text-primary">{{ row.group }}</td>
                <td>{{ row.condition }}</td>
                <td class="whitespace-nowrap font-bold text-accent-text">{{ row.share }}</td>
                <td>{{ row.basis }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>
    </ToolsToolShell>

    <CtaArticleTriageModal
      :is-open="toolPage.isTriageOpen.value"
      :cta-copy="toolPage.ctaCopy.value"
      default-subject="other"
      :initial-message="triageInitialMessage"
      :article-title="INHERITANCE_TOOL_META.title"
      :phone-number="toolPage.config.public.lawyerPhone"
      :eitaa-id="toolPage.config.public.eitaaId"
      :lawyer-name="toolPage.config.public.lawyerName"
      placement="tool_page"
      :is-submitting="toolPage.inquiry.isSubmitting.value"
      :is-success="toolPage.inquiry.isSuccess.value"
      :success-message="toolPage.inquiry.successMessage.value"
      :error-message="toolPage.inquiry.errorMessage.value"
      @close="toolPage.closeTriage"
      @submit="handleTriageSubmit"
      @reset-form="toolPage.inquiry.reset"
      @track-cta="toolPage.analytics.trackCta"
      @track-intent="toolPage.analytics.trackCtaIntent"
    />
  </div>
</template>
