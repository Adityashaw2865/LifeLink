import User from '@/models/User';
import DonorProfile from '@/models/DonorProfile';
import RecipientProfile from '@/models/RecipientProfile';
import Hospital from '@/models/Hospital';
import Transplant from '@/models/Transplant';
import MatchRequest from '@/models/MatchRequest';
import { handler, ok } from '@/lib/utils';

export const GET = handler(async () => {
  const since = new Date(); since.setMonth(since.getMonth() - 11); since.setDate(1); since.setHours(0, 0, 0, 0);
  const [users, donors, recipients, hospitals, pendingHospitals, transplants, matches, registrations, organs, cities, dupes] = await Promise.all([
    User.countDocuments(), DonorProfile.countDocuments({ status: { $ne: 'withdrawn' } }), RecipientProfile.countDocuments({ status: 'waitlisted' }),
    Hospital.countDocuments({ status: 'approved' }), Hospital.countDocuments({ status: 'pending' }),
    Transplant.countDocuments({ status: 'completed' }), MatchRequest.countDocuments(),
    User.aggregate([{ $match: { createdAt: { $gte: since } } }, { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } }, count: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
    DonorProfile.aggregate([{ $unwind: '$organs' }, { $group: { _id: '$organs', count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
    User.aggregate([{ $match: { city: { $nin: [null, ''] } } }, { $group: { _id: '$city', count: { $sum: 1 } } }, { $sort: { count: -1 } }, { $limit: 12 }]),
    // Fraud / misuse signal: several accounts sharing one phone number.
    User.aggregate([{ $match: { phone: { $nin: [null, ''] } } }, { $group: { _id: '$phone', count: { $sum: 1 }, users: { $push: '$_id' } } }, { $match: { count: { $gt: 1 } } }, { $limit: 20 }]),
  ]);
  return ok({
    totals: { users, donors, recipients, hospitals, pendingHospitals, transplants, matches },
    registrations, organs, cities,
    flags: dupes.map((d) => ({ type: 'duplicate_phone', phone: d._id, accounts: d.count, users: d.users })),
  });
}, { roles: ['admin'] });
