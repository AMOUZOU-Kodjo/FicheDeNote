// UUID v4 pour les entités, UUID v5 déterministe pour la clé (assessment_id, student_id) d'une note.
const GRADE_NAMESPACE = '9f0e2c4a-5b67-4d81-8e23-1a2b3c4d5e6f';

export function newId() {
  if (!globalThis.crypto?.randomUUID) {
    throw new Error('crypto.randomUUID indisponible sur cet appareil');
  }
  return globalThis.crypto.randomUUID();
}

function uuidToBytes(uuid) {
  return Uint8Array.from(uuid.replace(/-/g, '').match(/../g).map((hex) => parseInt(hex, 16)));
}

function bytesToUuid(bytes) {
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20, 32),
  ].join('-');
}

/** Deux appareils produisent le même identifiant pour le même couple évaluation/élève. */
export async function gradeId(assessmentId, studentId) {
  const namespace = uuidToBytes(GRADE_NAMESPACE);
  const name = new TextEncoder().encode(`${assessmentId}\u0000${studentId}`);
  const input = new Uint8Array(namespace.length + name.length);
  input.set(namespace);
  input.set(name, namespace.length);

  const digest = await globalThis.crypto.subtle.digest('SHA-1', input);
  const bytes = new Uint8Array(digest).slice(0, 16);
  bytes[6] = (bytes[6] & 0x0f) | 0x50;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  return bytesToUuid(bytes);
}
