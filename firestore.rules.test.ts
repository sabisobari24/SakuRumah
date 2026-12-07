/**
 * Payload-First Security Spec Verification Suite (Dirty Dozen Assertions)
 * Verifies client-side sanitization & blueprint structural invariants aligned with firestore.rules.
 */

export interface SecurityTestCase {
  name: string;
  expected: 'PERMISSION_DENIED' | 'ALLOWED';
  payload: Record<string, unknown>;
}

const VALID_ID_REGEX = /^[a-zA-Z0-9_-]+$/;
const VALID_DATE_REGEX = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;

export function validateTransactionPayload(
  data: Record<string, unknown>,
  authUid: string | null,
  emailVerified: boolean,
  familyId: string,
  txId: string
): boolean {
  if (!authUid || !emailVerified) return false;
  if (!VALID_ID_REGEX.test(familyId) || !VALID_ID_REGEX.test(txId)) return false;
  const requiredKeys = [
    'id',
    'familyId',
    'type',
    'category',
    'amount',
    'date',
    'monthKey',
    'memberName',
    'account',
    'note',
    'goalId',
    'createdBy',
  ];
  const keys = Object.keys(data);
  if (!requiredKeys.every((k) => keys.includes(k))) return false;
  if (keys.some((k) => ![...requiredKeys, 'createdAt', 'updatedAt'].includes(k))) return false;
  if (data.id !== txId || data.familyId !== familyId || data.createdBy !== authUid) return false;
  if (typeof data.amount !== 'number' || data.amount <= 0 || data.amount > 100_000_000_000) return false;
  if (typeof data.date !== 'string' || !VALID_DATE_REGEX.test(data.date)) return false;
  return true;
}

export function validateFamilyMessagePayload(
  data: Record<string, unknown>,
  authUid: string | null,
  emailVerified: boolean,
  familyId: string,
  messageId: string
): boolean {
  if (!authUid || !emailVerified) return false;
  if (!VALID_ID_REGEX.test(familyId) || !VALID_ID_REGEX.test(messageId)) return false;
  const requiredKeys = [
    'id',
    'familyId',
    'senderUid',
    'senderName',
    'senderRole',
    'text',
    'topic',
    'relatedAmount',
  ];
  const keys = Object.keys(data);
  if (!requiredKeys.every((k) => keys.includes(k))) return false;
  if (keys.some((k) => ![...requiredKeys, 'createdAt'].includes(k))) return false;
  if (data.id !== messageId || data.familyId !== familyId || data.senderUid !== authUid) return false;
  if (typeof data.text !== 'string' || data.text.length < 1 || data.text.length > 500) return false;
  if (typeof data.relatedAmount !== 'number' || data.relatedAmount < 0 || data.relatedAmount > 100_000_000_000) return false;
  return true;
}

export const dirtyDozenCases: SecurityTestCase[] = [
  { name: '1. Unauthenticated Write', expected: 'PERMISSION_DENIED', payload: {} },
  { name: '2. Unverified Email Write', expected: 'PERMISSION_DENIED', payload: { amount: 50000 } },
  { name: '3. Shadow Field Injection', expected: 'PERMISSION_DENIED', payload: { isAdmin: true } },
  { name: '4. Identity Spoofing', expected: 'PERMISSION_DENIED', payload: { createdBy: 'other-user' } },
  { name: '5. Negative Amount', expected: 'PERMISSION_DENIED', payload: { amount: -10000 } },
  { name: '6. Invalid Date Format', expected: 'PERMISSION_DENIED', payload: { date: '06-12-2026' } },
  { name: '7. Empty Chat Message', expected: 'PERMISSION_DENIED', payload: { text: '' } },
];
