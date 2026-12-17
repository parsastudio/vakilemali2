<script setup lang="ts">
import { EditorContent, useEditor } from '@tiptap/vue-3';
import Image from '@tiptap/extension-image';
import StarterKit from '@tiptap/starter-kit';
import { Table, TableCell, TableHeader, TableRow } from '@tiptap/extension-table';
import {
  Bold,
  Heading2,
  Heading3,
  Heading4,
  Image as ImageIcon,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  Quote,
  Redo,
  Strikethrough,
  Table as TableIcon,
  Underline as UnderlineIcon,
  Undo,
  Unlink,
} from 'lucide-vue-next';

const BLOCK_ELEMENT_TAGS = new Set([
  'address',
  'article',
  'aside',
  'blockquote',
  'dd',
  'details',
  'div',
  'dl',
  'dt',
  'fieldset',
  'figcaption',
  'figure',
  'footer',
  'form',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'header',
  'hgroup',
  'hr',
  'li',
  'main',
  'nav',
  'ol',
  'p',
  'pre',
  'section',
  'table',
  'ul',
]);

function escapeTextForHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function normalizeEditorHtml(rawHtml: string | null | undefined): string {
  if (!rawHtml || !rawHtml.trim() || typeof DOMParser === 'undefined') {
    return rawHtml ?? '';
  }

  const doc = new DOMParser().parseFromString(rawHtml.replace(/\r\n?/g, '\n'), 'text/html');

  function convertNodeList(container: Element): string {
    const parts: string[] = [];
    let pendingHtml = '';

    const flush = (): void => {
      const trimmed = pendingHtml.trim();
      pendingHtml = '';
      if (!trimmed) return;
      const withBreaks = trimmed
        .replace(/(<br\s*\/?>)[ \t]*\n+/gi, '$1')
        .replace(/\n+[ \t]*(<br\s*\/?>)/gi, '$1')
        .replace(/[ \t]*\n+[ \t]*/g, '<br>');
      const textCheck = withBreaks.replace(/<br\s*\/?>|&nbsp;|\u00A0|\s/gi, '');
      if (!textCheck && !/<img\b/i.test(withBreaks)) return;
      parts.push(`<p>${withBreaks}</p>`);
    };

    for (const node of Array.from(container.childNodes)) {
      if (node.nodeType === Node.TEXT_NODE) {
        const text = (node.textContent ?? '').replace(/\r\n?/g, '\n');
        const segments = text.split(/\n{2,}/);
        pendingHtml += escapeTextForHtml(segments[0] ?? '');
        for (let i = 1; i < segments.length; i++) {
          flush();
          pendingHtml += escapeTextForHtml(segments[i] ?? '');
        }
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        const el = node as HTMLElement;
        if (BLOCK_ELEMENT_TAGS.has(el.tagName.toLowerCase())) {
          flush();
          parts.push(el.outerHTML);
        } else {
          pendingHtml += el.outerHTML;
        }
      }
    }

    flush();
    return parts.join('\n');
  }

  for (const bq of Array.from(doc.body.querySelectorAll('blockquote'))) {
    bq.innerHTML = convertNodeList(bq);
  }
  doc.body.innerHTML = convertNodeList(doc.body);
  return doc.body.innerHTML;
}

const props = defineProps<{
  modelValue: string;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: string];
  requestImage: [];
}>();

const lastEmittedHtml = ref<string | null>(null);

const editor = useEditor({
  content: normalizeEditorHtml(props.modelValue),
  extensions: [
    StarterKit.configure({
      heading: {
        levels: [2, 3, 4],
      },
      link: {
        openOnClick: false,
      },
    }),
    Image,
    Table.configure({
      resizable: true,
    }),
    TableRow,
    TableHeader,
    TableCell,
  ],
  editorProps: {
    attributes: {
      class:
        'article-prose min-h-[420px] rounded-b-xl border border-t-0 border-input-border bg-surface p-5 text-right focus:outline-none [&_img.ProseMirror-selectednode]:ring-2 [&_img.ProseMirror-selectednode]:ring-accent',
    },
  },
  onUpdate: ({ editor: instance }) => {
    const html = instance.getHTML();
    lastEmittedHtml.value = html;
    emit('update:modelValue', html);
  },
});

function handleSetLink(): void {
  const instance = editor.value;
  if (!instance) return;

  const previousUrl = instance.getAttributes('link').href as string | undefined;
  const rawUrl = window.prompt('نشانی پیوند (URL) را وارد کنید:', previousUrl ?? 'https://');
  if (rawUrl === null) return;

  const trimmed = rawUrl.trim();
  if (!trimmed) {
    instance.chain().focus().unsetLink().run();
    return;
  }

  instance.chain().focus().setLink({ href: trimmed }).run();
}

function insertImage(src: string, alt = ''): void {
  const instance = editor.value;
  if (!instance || !src) return;
  instance.chain().focus().setImage({ src, alt }).run();
}

defineExpose({
  insertImage,
});

watch(
  () => props.modelValue,
  (nextHtml) => {
    const instance = editor.value;
    if (!instance || nextHtml === lastEmittedHtml.value) return;

    const normalized = normalizeEditorHtml(nextHtml);
    if (instance.getHTML() !== normalized) {
      instance.commands.setContent(normalized, { emitUpdate: false });
    }
  },
);

onBeforeUnmount(() => {
  editor.value?.destroy();
});
</script>

<template>
  <div v-if="editor" class="flex w-full flex-col">
    <div class="flex flex-wrap items-center gap-1 rounded-t-xl border border-input-border bg-surface-subtle p-2">
      <button
        type="button"
        title="ضخیم"
        class="rounded-lg p-2 transition-colors hover:bg-muted"
        :class="editor.isActive('bold') ? 'bg-primary text-primary-foreground' : 'text-foreground'"
        @click="editor.chain().focus().toggleBold().run()"
      >
        <Bold class="h-4 w-4" />
      </button>

      <button
        type="button"
        title="مورب"
        class="rounded-lg p-2 transition-colors hover:bg-muted"
        :class="editor.isActive('italic') ? 'bg-primary text-primary-foreground' : 'text-foreground'"
        @click="editor.chain().focus().toggleItalic().run()"
      >
        <Italic class="h-4 w-4" />
      </button>

      <button
        type="button"
        title="زیرخط"
        class="rounded-lg p-2 transition-colors hover:bg-muted"
        :class="editor.isActive('underline') ? 'bg-primary text-primary-foreground' : 'text-foreground'"
        @click="editor.chain().focus().toggleUnderline().run()"
      >
        <UnderlineIcon class="h-4 w-4" />
      </button>

      <button
        type="button"
        title="خط‌خورده"
        class="rounded-lg p-2 transition-colors hover:bg-muted"
        :class="editor.isActive('strike') ? 'bg-primary text-primary-foreground' : 'text-foreground'"
        @click="editor.chain().focus().toggleStrike().run()"
      >
        <Strikethrough class="h-4 w-4" />
      </button>

      <span class="mx-1 h-5 w-px bg-border" />

      <button
        type="button"
        title="تیتر ۲"
        class="rounded-lg p-2 transition-colors hover:bg-muted"
        :class="editor.isActive('heading', { level: 2 }) ? 'bg-primary text-primary-foreground' : 'text-foreground'"
        @click="editor.chain().focus().toggleHeading({ level: 2 }).run()"
      >
        <Heading2 class="h-4 w-4" />
      </button>

      <button
        type="button"
        title="تیتر ۳"
        class="rounded-lg p-2 transition-colors hover:bg-muted"
        :class="editor.isActive('heading', { level: 3 }) ? 'bg-primary text-primary-foreground' : 'text-foreground'"
        @click="editor.chain().focus().toggleHeading({ level: 3 }).run()"
      >
        <Heading3 class="h-4 w-4" />
      </button>

      <button
        type="button"
        title="تیتر ۴"
        class="rounded-lg p-2 transition-colors hover:bg-muted"
        :class="editor.isActive('heading', { level: 4 }) ? 'bg-primary text-primary-foreground' : 'text-foreground'"
        @click="editor.chain().focus().toggleHeading({ level: 4 }).run()"
      >
        <Heading4 class="h-4 w-4" />
      </button>

      <span class="mx-1 h-5 w-px bg-border" />

      <button
        type="button"
        title="لیست نشانه‌دار"
        class="rounded-lg p-2 transition-colors hover:bg-muted"
        :class="editor.isActive('bulletList') ? 'bg-primary text-primary-foreground' : 'text-foreground'"
        @click="editor.chain().focus().toggleBulletList().run()"
      >
        <List class="h-4 w-4" />
      </button>

      <button
        type="button"
        title="لیست شماره‌دار"
        class="rounded-lg p-2 transition-colors hover:bg-muted"
        :class="editor.isActive('orderedList') ? 'bg-primary text-primary-foreground' : 'text-foreground'"
        @click="editor.chain().focus().toggleOrderedList().run()"
      >
        <ListOrdered class="h-4 w-4" />
      </button>

      <button
        type="button"
        title="نقل‌قول"
        class="rounded-lg p-2 transition-colors hover:bg-muted"
        :class="editor.isActive('blockquote') ? 'bg-primary text-primary-foreground' : 'text-foreground'"
        @click="editor.chain().focus().toggleBlockquote().run()"
      >
        <Quote class="h-4 w-4" />
      </button>

      <button
        type="button"
        title="خط جداکننده"
        class="rounded-lg p-2 text-foreground transition-colors hover:bg-muted"
        @click="editor.chain().focus().setHorizontalRule().run()"
      >
        <Minus class="h-4 w-4" />
      </button>

      <button
        type="button"
        title="درج یا ویرایش پیوند"
        class="rounded-lg p-2 transition-colors hover:bg-muted"
        :class="editor.isActive('link') ? 'bg-primary text-primary-foreground' : 'text-foreground'"
        @click="handleSetLink"
      >
        <Link2 class="h-4 w-4" />
      </button>

      <button
        v-if="editor.isActive('link')"
        type="button"
        title="حذف پیوند"
        class="rounded-lg p-2 text-destructive transition-colors hover:bg-destructive-surface"
        @click="editor.chain().focus().unsetLink().run()"
      >
        <Unlink class="h-4 w-4" />
      </button>

      <span class="mx-1 h-5 w-px bg-border" />

      <button
        type="button"
        title="درج تصویر از کتابخانه رسانه"
        class="rounded-lg p-2 text-foreground transition-colors hover:bg-muted"
        @click="emit('requestImage')"
      >
        <ImageIcon class="h-4 w-4" />
      </button>

      <button
        type="button"
        title="درج جدول ۳×۳"
        class="rounded-lg p-2 text-foreground transition-colors hover:bg-muted"
        @click="editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()"
      >
        <TableIcon class="h-4 w-4" />
      </button>

      <div v-if="editor.isActive('table')" class="flex flex-wrap items-center gap-1 rounded-lg bg-surface p-1 text-[11px] font-bold">
        <button
          type="button"
          class="rounded bg-surface-subtle px-2 py-1 hover:bg-muted"
          @click="editor.chain().focus().addColumnAfter().run()"
        >
          +ستون
        </button>
        <button
          type="button"
          class="rounded bg-surface-subtle px-2 py-1 hover:bg-muted"
          @click="editor.chain().focus().addRowAfter().run()"
        >
          +ردیف
        </button>
        <button
          type="button"
          class="rounded bg-destructive-surface px-2 py-1 text-destructive"
          @click="editor.chain().focus().deleteColumn().run()"
        >
          حذف ستون
        </button>
        <button
          type="button"
          class="rounded bg-destructive-surface px-2 py-1 text-destructive"
          @click="editor.chain().focus().deleteRow().run()"
        >
          حذف ردیف
        </button>
      </div>

      <div class="flex-1" />

      <button
        type="button"
        title="بازگشت"
        :disabled="!editor.can().undo()"
        class="rounded-lg p-2 text-foreground transition-colors hover:bg-muted disabled:opacity-40"
        @click="editor.chain().focus().undo().run()"
      >
        <Undo class="h-4 w-4" />
      </button>

      <button
        type="button"
        title="جلو"
        :disabled="!editor.can().redo()"
        class="rounded-lg p-2 text-foreground transition-colors hover:bg-muted disabled:opacity-40"
        @click="editor.chain().focus().redo().run()"
      >
        <Redo class="h-4 w-4" />
      </button>
    </div>

    <EditorContent :editor="editor" />
  </div>
</template>
