/**
 * Firestore Security Rules Test Specification (Dirty Dozen Verification)
 * Run against Firebase Emulator Suite with @firebase/rules-unit-testing if installed locally.
 */
export const dirtyDozenCases = [
  { name: 'Identity Spoofing on /users/{otherUid}', path: '/users/userB', op: 'create', expect: 'PERMISSION_DENIED' },
  { name: 'Self-Assigned Admin Role', path: '/users/userA', op: 'create', payload: { role: 'ADMIN' }, expect: 'PERMISSION_DENIED' },
  { name: 'Unverified Email Write', path: '/users/userA', op: 'create', auth: { uid: 'userA', email_verified: false }, expect: 'PERMISSION_DENIED' },
  { name: 'Shadow Field Injection', path: '/users/userA', op: 'create', payload: { isGoogleCertified: true }, expect: 'PERMISSION_DENIED' },
  { name: 'PII Cross-User Read', path: '/users/userB', op: 'get', auth: { uid: 'userA', email_verified: true }, expect: 'PERMISSION_DENIED' },
  { name: 'PII Blanket List Scrape', path: '/users', op: 'list', auth: { uid: 'userA', email_verified: true }, expect: 'PERMISSION_DENIED' },
  { name: 'Orphaned Analysis Write', path: '/users/userA/analyses/TRUTH-TXT-1', op: 'create', expect: 'PERMISSION_DENIED' },
  { name: 'Cross-Tenant Analysis ownerId', path: '/users/userA/analyses/TRUTH-TXT-2', op: 'create', payload: { ownerId: 'userB' }, expect: 'PERMISSION_DENIED' },
  { name: 'ID Poisoning', path: '/users/userA/analyses/bad$id!', op: 'create', expect: 'PERMISSION_DENIED' },
  { name: 'Score Out of Range', path: '/users/userA/analyses/TRUTH-TXT-3', op: 'create', payload: { credibilityScore: 999 }, expect: 'PERMISSION_DENIED' },
  { name: 'Timestamp Forgery', path: '/users/userA/preferences/settings', op: 'create', payload: { updatedAt: '2020-01-01T00:00:00Z' }, expect: 'PERMISSION_DENIED' },
  { name: 'Array Bomb > 20 items', path: '/users/userA/analyses/TRUTH-TXT-4', op: 'create', payload: { extractedClaimsSize: 25 }, expect: 'PERMISSION_DENIED' },
];
