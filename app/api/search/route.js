import Article from '@/models/Article';
import Hospital from '@/models/Hospital';
import { handler, ok, escapeRegex } from '@/lib/utils';

// Powers the Ctrl/Cmd+K command palette.
export const GET = handler(async (req) => {
  const q = (new URL(req.url).searchParams.get('q') || '').trim();
  if (q.length < 2) return ok({ articles: [], hospitals: [] });
  const re = new RegExp(escapeRegex(q), 'i');
  const [articles, hospitals] = await Promise.all([
    Article.find({ published: true, $or: [{ title: re }, { summary: re }] }).select('title slug category').limit(5),
    Hospital.find({ status: 'approved', $or: [{ name: re }, { city: re }] }).select('name city').limit(5),
  ]);
  return ok({ articles, hospitals });
});
