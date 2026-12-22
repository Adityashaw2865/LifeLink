// Shared enums used by models, validation and the matching engine.
exports.ROLES = ['donor', 'recipient', 'hospital', 'admin'];
exports.BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
exports.ORGANS = ['kidney', 'liver', 'heart', 'lungs', 'pancreas', 'cornea'];
exports.MATCH_STATUS = ['suggested', 'hospital_review', 'approved', 'rejected', 'confirmed'];
// Allowed status transitions for a match (a tiny state machine).
exports.MATCH_FLOW = {
  suggested: ['hospital_review', 'rejected'],
  hospital_review: ['approved', 'rejected'],
  approved: ['confirmed', 'rejected'],
  rejected: [],
  confirmed: [],
};
exports.RECIPIENT_STATUS = ['registered', 'verified', 'waitlisted', 'matched', 'surgery', 'recovery', 'cancelled'];
exports.URGENCY_LABEL = { 1: 'Low', 2: 'Low', 3: 'Medium', 4: 'High', 5: 'Critical' };
