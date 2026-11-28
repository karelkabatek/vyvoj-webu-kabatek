import sanitizeHtml from 'sanitize-html';
import { createReader } from '../nebula-cms-supabase';
import type { Entry } from '../nebula-cms-core/types';

export type BlogArticle = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  coverImage: string;
  coverImageAlt: string;
  category: string;
  author: string;
  publishedAt: string;
  updatedAt: string;
  bodyHtml: string;
  readingMinutes: number;
};

const supabaseUrl = process.env.PUBLIC_SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL ?? '';
const supabaseKey = process.env.PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.SUPABASE_PUBLISHABLE_KEY ?? process.env.SUPABASE_ANON_KEY ?? '';

const richTextOptions: sanitizeHtml.IOptions = {
  allowedTags: [
    'a', 'blockquote', 'br', 'code', 'em', 'h2', 'h3', 'hr', 'img', 'li', 'ol', 'p',
    'pre', 's', 'span', 'strong', 'u', 'ul',
  ],
  allowedAttributes: {
    a: ['href', 'name', 'target', 'rel'],
    img: ['src', 'alt', 'title', 'width', 'height'],
    '*': ['style'],
  },
  allowedStyles: {
    '*': {
      color: [/^#[\da-f]{3,8}$/i, /^rgba?\([\d\s.,%]+\)$/i],
      'background-color': [/^#[\da-f]{3,8}$/i],
      'font-family': [/^[\w\s,"'-]+$/],
      'font-size': [/^\d{1,2}(?:\.\d+)?(?:px|rem|em|%)$/],
      'text-align': [/^(left|center|right|justify)$/],
    },
  },
  allowedSchemes: ['http', 'https', 'mailto', 'tel'],
  allowedSchemesAppliedToAttributes: ['href', 'src'],
  allowProtocolRelative: false,
  transformTags: {
    a: (tagName, attributes) => ({
      tagName,
      attribs: attributes.target === '_blank'
        ? { ...attributes, rel: 'noopener noreferrer' }
        : attributes,
    }),
  },
};

function textValue(value: unknown) {
  return typeof value === 'string' ? value.trim() : '';
}

function safeHtml(value: unknown) {
  return sanitizeHtml(typeof value === 'string' ? value : '', richTextOptions);
}

function toArticle(entry: Entry): BlogArticle {
  const data = entry.data;
  const bodyHtml = safeHtml(data.body);
  const plainText = bodyHtml.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  const readingMinutes = Math.max(1, Math.ceil(plainText.split(' ').filter(Boolean).length / 200));
  const publishedAt = textValue(data.publishedAt) || entry.updatedAt || '';

  return {
    id: entry.id,
    slug: entry.slug ?? '',
    title: textValue(data.title) || 'Bez názvu',
    excerpt: textValue(data.excerpt),
    coverImage: textValue(data.coverImage),
    coverImageAlt: textValue(data.coverImageAlt),
    category: textValue(data.category),
    author: textValue(data.author),
    publishedAt,
    updatedAt: entry.updatedAt,
    bodyHtml,
    readingMinutes,
  };
}

function getReader() {
  if (!supabaseUrl || !supabaseKey) return null;
  return createReader({ url: supabaseUrl, anonKey: supabaseKey });
}

export async function getBlogArticles(): Promise<BlogArticle[]> {
  const reader = getReader();
  if (!reader) return [];
  const entries = await reader.list('blog');
  return entries
    .map(toArticle)
    .filter((article) => article.slug && article.title !== 'Bez názvu')
    .sort((a, b) => {
      const dateA = Date.parse(a.publishedAt) || Date.parse(a.updatedAt) || 0;
      const dateB = Date.parse(b.publishedAt) || Date.parse(b.updatedAt) || 0;
      return dateB - dateA;
    });
}

export async function getBlogArticle(slug: string): Promise<BlogArticle | null> {
  const reader = getReader();
  if (!reader || !slug) return null;
  const entry = await reader.bySlug('blog', slug);
  return entry ? toArticle(entry) : null;
}

export function formatBlogDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ''
    : new Intl.DateTimeFormat('cs-CZ', { day: 'numeric', month: 'long', year: 'numeric' }).format(date);
}
