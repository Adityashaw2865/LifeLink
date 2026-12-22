import DonorProfile from '@/models/DonorProfile';
import RecipientProfile from '@/models/RecipientProfile';
import Hospital from '@/models/Hospital';
import Transplant from '@/models/Transplant';
import { handler, ok } from '@/lib/utils';

// Public counters for the landing page.
export const GET = handler(async () => {
  const [donors, hospitals, waiting, transplants] = await Promise.all([
    DonorProfile.countDocuments({ status: { $ne: 'withdrawn' } }), Hospital.countDocuments({ status: 'approved' }),
    RecipientProfile.countDocuments({ status: 'waitlisted' }), Transplant.countDocuments({ status: 'completed' }),
  ]);
  return ok({ donors, hospitals, waiting, transplants });
});
