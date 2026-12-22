import Article from '@/models/Article';
import { handler, ok, fail, audit } from '@/lib/utils';

export const GET = handler(async (req, { params }) => {
  const a = await Article.findOne({ slug: params.slug, published: true });
  return a ? ok(a) : fail('Article not found.', 404);
});

// Admin: publish / unpublish.
export const PATCH = handler(async (req, { session, params }) => {
  const a = await Article.findOne({ slug: params.slug });
  if (!a) return fail('Article not found.', 404);
  a.published = !a.published; await a.save();
  await audit(req, { actor: session.user, action: a.published ? 'article.publish' : 'article.unpublish', target: a.slug });
  return ok(a);
}, { roles: ['admin'] });

export const DELETE = handler(async (req, { session, params }) => {
  const a = await Article.findOneAndDelete({ slug: params.slug });
  if (!a) return fail('Article not found.', 404);
  await audit(req, { actor: session.user, action: 'article.delete', target: params.slug });
  return ok({ deleted: true });
}, { roles: ['admin'] });
