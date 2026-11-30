export type AuditAction = 'CREATE' | 'UPDATE' | 'DELETE';

export interface AuditLogEntry {
  id: string;
  sequence_num: number;
  entity_type: string;
  tab_name?: string;
  entry_id: string;
  parent_record_id?: string | null;
  action: AuditAction;
  changed_by: string;
  changed_at: string; // UTC ISO-8601 timestamp
  old_data: Record<string, unknown> | null;
  new_data: Record<string, unknown> | null;
  prev_hash: string;
  record_hash: string;
}

export interface AuditFieldDiff {
  field: string;
  oldValue: unknown;
  newValue: unknown;
}

export interface AuditVerificationResult {
  isIntact: boolean;
  totalRecords: number;
  brokenSequenceNum: number | null;
  reason: string;
  verifiedAt: string;
}

/**
 * Deterministic canonical JSON serialization (recursively sorts all object keys).
 * Guarantees identical byte strings across browser and Node.js server verification.
 */
export function canonicalJson(value: unknown): string {
  if (value === null || value === undefined) return 'null';
  if (typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalJson(item)).join(',')}]`;
  }
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj)
    .filter((k) => obj[k] !== undefined)
    .sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalJson(obj[k])}`).join(',')}}`;
}

/**
 * Builds the exact pipe-delimited canonical pre-image for SHA-256 hashing.
 * Includes sequence_num, tab_name, record_id (entry_id), parent_record_id, action,
 * changed_by, changed_at, canonical JSON of old_data & new_data, and prev_hash.
 */
export function buildAuditHashPayload(fields: {
  sequence_num: number;
  tab_name?: string;
  entity_type?: string;
  entry_id: string;
  parent_record_id?: string | null;
  action: AuditAction;
  changed_by: string;
  changed_at: string;
  old_data: Record<string, unknown> | null;
  new_data: Record<string, unknown> | null;
  prev_hash: string;
}): string {
  return [
    String(fields.sequence_num),
    fields.tab_name ?? fields.entity_type ?? '',
    fields.entry_id,
    fields.parent_record_id ?? '',
    fields.action,
    fields.changed_by,
    fields.changed_at,
    canonicalJson(fields.old_data),
    canonicalJson(fields.new_data),
    fields.prev_hash,
  ].join('|');
}

/**
 * Pure TypeScript FIPS 180-4 SHA-256 returning a 64-character lowercase hex digest.
 * Matches Node.js crypto.createHash('sha256') and PostgreSQL digest(..., 'sha256') bit-for-bit,
 * while remaining synchronous so Zustand state transitions are atomic with zero race conditions.
 */
const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function rotr(x: number, n: number): number {
  return (x >>> n) | (x << (32 - n));
}

export function sha256Hex(message: string): string {
  const utf8 = new TextEncoder().encode(message);
  const bitLen = utf8.length * 8;
  const paddedLen = Math.ceil((utf8.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(utf8);
  padded[utf8.length] = 0x80;

  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Uint32Array(64);

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  return [h0, h1, h2, h3, h4, h5, h6, h7]
    .map((n) => n.toString(16).padStart(8, '0'))
    .join('');
}

export function computeAuditRecordHash(fields: {
  sequence_num: number;
  tab_name?: string;
  entity_type?: string;
  entry_id: string;
  parent_record_id?: string | null;
  action: AuditAction;
  changed_by: string;
  changed_at: string;
  old_data: Record<string, unknown> | null;
  new_data: Record<string, unknown> | null;
  prev_hash: string;
}): string {
  return sha256Hex(buildAuditHashPayload(fields));
}

export function verifyAuditChain(
  logs: AuditLogEntry[],
  hashFn: (payload: string) => string = sha256Hex
): AuditVerificationResult {
  const sorted = [...logs].sort((a, b) => a.sequence_num - b.sequence_num);
  let expectedPrevHash = 'GENESIS';

  for (let i = 0; i < sorted.length; i++) {
    const row = sorted[i];
    const expectedSeq = i + 1;
    if (row.sequence_num !== expectedSeq) {
      return {
        isIntact: false,
        totalRecords: sorted.length,
        brokenSequenceNum: row.sequence_num,
        reason: `Missing or reordered sequence detected: expected #${expectedSeq}, found #${row.sequence_num}.`,
        verifiedAt: new Date().toISOString(),
      };
    }

    if (row.prev_hash !== expectedPrevHash) {
      return {
        isIntact: false,
        totalRecords: sorted.length,
        brokenSequenceNum: row.sequence_num,
        reason: `Broken prev_hash chain link at sequence #${row.sequence_num} (expected ${expectedPrevHash.slice(0, 12)}..., found ${row.prev_hash.slice(0, 12)}...).`,
        verifiedAt: new Date().toISOString(),
      };
    }

    const recalculated = hashFn(buildAuditHashPayload(row));
    if (row.record_hash !== recalculated) {
      return {
        isIntact: false,
        totalRecords: sorted.length,
        brokenSequenceNum: row.sequence_num,
        reason: `SHA-256 record_hash mismatch at sequence #${row.sequence_num} — record data was modified after creation.`,
        verifiedAt: new Date().toISOString(),
      };
    }

    expectedPrevHash = row.record_hash;
  }

  return {
    isIntact: true,
    totalRecords: sorted.length,
    brokenSequenceNum: null,
    reason:
      sorted.length === 0
        ? 'No audit records logged yet — genesis chain ready.'
        : `All ${sorted.length} hash-chained records verified intact from GENESIS to #${sorted[sorted.length - 1].sequence_num}.`,
    verifiedAt: new Date().toISOString(),
  };
}

/**
 * Computes field-level before/after diffs between old_data and new_data snapshots.
 */
export function computeFieldDiffs(
  oldData: Record<string, unknown> | null,
  newData: Record<string, unknown> | null
): AuditFieldDiff[] {
  const keys = new Set<string>([
    ...Object.keys(oldData ?? {}),
    ...Object.keys(newData ?? {}),
  ]);
  const diffs: AuditFieldDiff[] = [];

  for (const field of Array.from(keys).sort()) {
    const oldVal = oldData ? oldData[field] : undefined;
    const newVal = newData ? newData[field] : undefined;
    if (canonicalJson(oldVal) !== canonicalJson(newVal)) {
      diffs.push({ field, oldValue: oldVal, newValue: newVal });
    }
  }
  return diffs;
}

export function formatAuditValue(value: unknown): string {
  if (value === undefined || value === null || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}
