import { z } from 'zod';
import { BLOOD_GROUPS, ORGANS, MATCH_STATUS } from '@/lib/constants';

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');
const phone = z.string().regex(/^\d{10}$/, 'Enter a 10-digit mobile number');
const password = z.string().min(8, 'At least 8 characters')
  .regex(/[A-Z]/, 'Add an uppercase letter').regex(/[a-z]/, 'Add a lowercase letter').regex(/\d/, 'Add a number');
const adult = z.coerce.date().refine((d) => (Date.now() - d) / 31557600000 >= 18, 'You must be 18 or older');
const geo = { lat: z.number().min(-90).max(90).optional(), lng: z.number().min(-180).max(180).optional() };

export const registerSchema = z.object({
  name: z.string().min(2).max(120),
  email: z.string().email(),
  password,
  role: z.enum(['donor', 'recipient', 'hospital']), // admins are created by seed/CLI only
  phone: phone.optional(),
  city: z.string().max(80).optional(),
});

export const donorSchema = z.object({
  dob: adult,
  gender: z.enum(['male', 'female', 'other']).optional(),
  bloodGroup: z.enum(BLOOD_GROUPS),
  weightKg: z.number().min(30).max(250).optional(),
  hla: z.array(z.string()).max(12).optional(),
  conditions: z.array(z.string()).max(12).optional(),
  organs: z.array(z.enum(ORGANS)).min(1, 'Choose at least one organ'),
  donationType: z.enum(['deceased', 'living']).default('deceased'),
  nextOfKin: z.object({ name: z.string().min(2), relation: z.string(), phone, email: z.string().email().optional() }),
  city: z.string().optional(), ...geo,
  consent: z.literal(true, { errorMap: () => ({ message: 'Consent is required' }) }),
  signature: z.string().min(2),
});
export const donorPatchSchema = donorSchema.pick({ organs: true, conditions: true, weightKg: true, nextOfKin: true }).partial();

export const recipientSchema = z.object({
  dob: z.coerce.date(),
  weightKg: z.number().min(2).max(250).optional(),
  bloodGroup: z.enum(BLOOD_GROUPS),
  organNeeded: z.enum(ORGANS),
  urgency: z.number().int().min(1).max(5),
  diagnosis: z.string().min(3).max(300),
  hospital: objectId.optional(),
  city: z.string().optional(), ...geo,
  consent: z.literal(true),
});
export const recipientActionSchema = z.object({
  action: z.enum(['verify', 'cancel']),
  urgency: z.number().int().min(1).max(5).optional(),
});

export const hospitalSchema = z.object({
  name: z.string().min(3), registrationNumber: z.string().min(6), city: z.string().min(2), state: z.string().optional(),
  organs: z.array(z.enum(ORGANS)).min(1), icuBeds: z.number().int().min(0).optional(), surgeons: z.number().int().min(0).optional(),
  coordinator: z.object({ name: z.string().min(2), email: z.string().email(), phone: phone.optional() }),
  ...geo,
});
export const hospitalActionSchema = z.object({ action: z.enum(['approve', 'reject']) });

export const organSchema = z.object({ type: z.enum(ORGANS), donorId: objectId, viabilityHours: z.number().min(1).max(240) });
export const matchCreateSchema = z.object({ organId: objectId, recipientId: objectId });
export const matchStatusSchema = z.object({ status: z.enum(MATCH_STATUS), note: z.string().max(300).optional() });
export const transplantSchema = z.object({
  matchId: objectId, surgeon: z.string().min(2), theatre: z.string().min(2),
  scheduledAt: z.coerce.date().refine((d) => d > new Date(), 'Pick a future time'),
});
export const transplantPatchSchema = z.object({
  action: z.enum(['complete', 'cancel', 'note']), outcome: z.string().optional(), note: z.string().max(1000).optional(),
});
export const appointmentSchema = z.object({
  hospitalId: objectId, scheduledAt: z.coerce.date().refine((d) => d > new Date(), 'Pick a future time'),
});
export const messageSchema = z.object({ to: objectId, body: z.string().min(1).max(2000) });
export const articleSchema = z.object({
  title: z.string().min(5), category: z.string().min(2), summary: z.string().max(300).optional(),
  body: z.union([z.array(z.string()), z.string()]), published: z.boolean().optional(),
});
export const adminUserActionSchema = z.object({ action: z.enum(['block', 'unblock', 'verify']) });
