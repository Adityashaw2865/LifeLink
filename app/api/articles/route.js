import Article from '@/models/Article';
import { handler, ok, body, paging, audit, escapeRegex } from '@/lib/utils';
import { articleSchema } from '@/lib/schemas';

// Public: search + category filter + pagination.
export const GET = handler(async (req) => {
  const { page, limit, skip, sp } = paging(req);
  const f = { published: true };
  if (sp.get('category')) f.category = sp.get('category');
  if (sp.get('q')) { const re = new RegExp(escapeRegex(sp.get('q')), 'i'); f.$or = [{ title: re }, { summary: re }, { body: re }]; }
  const [items, total] = await Promise.all([
    Article.find(f).select('-body').sort('-createdAt').skip(skip).limit(limit), Article.countDocuments(f),
  ]);
  return ok(items, { page, limit, total, categories: await Article.distinct('category', { published: true }) });
});

export const POST = handler(async (req, { session }) => {
  const d = await body(req, articleSchema);
  const paragraphs = Array.isArray(d.body) ? d.body : d.body.split(/\n\s*\n/).filter(Boolean);
  const slug = d.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80);
  const a = await Article.create({ title: d.title, slug, category: d.category, summary: d.summary, body: paragraphs,
    readMinutes: Math.max(1, Math.round(paragraphs.join(' ').split(/\s+/).length / 200)), published: d.published ?? true });
  await audit(req, { actor: session.user, action: 'article.create', target: slug });
  return ok(a, null, 201);
}, { roles: ['admin'] });
