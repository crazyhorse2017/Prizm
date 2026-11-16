/**
 * Prizm Client-Side End-to-End Encryption (E2EE) Utility
 * Uses Web Crypto API: ECDH (P-256) key exchange -> HKDF (SHA-256) -> AES-GCM (256-bit).
 * Plaintext messages and shared media payloads are encrypted/decrypted exclusively on user devices.
 */

import type { DecryptedDmPayload, EncryptedE2eeBackup } from '../types/prizm.ts';

export interface StoredE2EEKeypair {
  userId: string;
  publicJwk: JsonWebKey;
  privateJwk: JsonWebKey;
  createdAt: string;
}

const KEY_STORAGE_PREFIX = 'prizm_e2ee_keypair_v1:';
const KEYRING_STORAGE_PREFIX = 'prizm_e2ee_keyring_v1:';
const HKDF_INFO = new TextEncoder().encode('prizm-dm-e2ee-v1');
const KEY_MISMATCH_TEXT =
  'This message was encrypted for an encryption key this browser does not have. Unlock messages with your password to read it.';
const BACKUP_PBKDF2_ITERATIONS = 120000;
const inFlightEnsureMap = new Map<string, Promise<EnsureE2EEKeysResult>>();

function getStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // Ignore storage access errors in restricted contexts
  }
  return null;
}

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToUint8(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function getSubtle(): SubtleCrypto {
  const subtle = typeof globalThis !== 'undefined' ? globalThis.crypto?.subtle : undefined;
  if (!subtle) {
    throw new Error('Web Crypto SubtleCrypto is required for end-to-end encrypted messaging.');
  }
  return subtle;
}

export function isValidEcPublicJwk(jwk: any): jwk is JsonWebKey {
  return Boolean(
    jwk &&
      typeof jwk === 'object' &&
      jwk.kty === 'EC' &&
      jwk.crv === 'P-256' &&
      typeof jwk.x === 'string' &&
      typeof jwk.y === 'string' &&
      !jwk.d
  );
}

function isValidStoredBundle(parsed: any, userId: string): parsed is StoredE2EEKeypair {
  return Boolean(
    parsed &&
      parsed.userId === userId &&
      isValidEcPublicJwk(parsed.publicJwk) &&
      parsed.privateJwk &&
      typeof parsed.privateJwk.d === 'string'
  );
}

export function doEcPublicKeysMatch(a: any, b: any): boolean {
  return Boolean(
    isValidEcPublicJwk(a) &&
      isValidEcPublicJwk(b) &&
      a.x === b.x &&
      a.y === b.y
  );
}

export function getStoredE2EEKeys(userId: string): StoredE2EEKeypair | null {
  if (!userId) return null;
  const storage = getStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(`${KEY_STORAGE_PREFIX}${userId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (isValidStoredBundle(parsed, userId)) {
      return parsed;
    }
  } catch {
    // Corrupted cache ignored
  }
  return null;
}

export function getStoredE2EEKeyring(userId: string): StoredE2EEKeypair[] {
  if (!userId) return [];
  const primary = getStoredE2EEKeys(userId);
  const storage = getStorage();
  const seen = new Set<string>();
  const ring: StoredE2EEKeypair[] = [];

  const pushUnique = (entry: StoredE2EEKeypair | null | undefined) => {
    if (!entry || !isValidStoredBundle(entry, userId)) return;
    const fp = `${entry.publicJwk.x}:${entry.publicJwk.y}`;
    if (seen.has(fp)) return;
    seen.add(fp);
    ring.push(entry);
  };

  pushUnique(primary);
  if (storage) {
    try {
      const rawRing = storage.getItem(`${KEYRING_STORAGE_PREFIX}${userId}`);
      if (rawRing) {
        const parsed = JSON.parse(rawRing);
        if (Array.isArray(parsed)) {
          for (const item of parsed) {
            pushUnique(item);
          }
        }
      }
    } catch {
      // Ignore malformed keyring storage
    }
  }
  return ring;
}

export function saveStoredE2EEKeys(bundle: StoredE2EEKeypair): void {
  const storage = getStorage();
  if (!storage || !bundle?.userId) return;
  try {
    const existingPrimary = getStoredE2EEKeys(bundle.userId);
    const existingRing = getStoredE2EEKeyring(bundle.userId);
    storage.setItem(`${KEY_STORAGE_PREFIX}${bundle.userId}`, JSON.stringify(bundle));

    const merged: StoredE2EEKeypair[] = [bundle];
    const seen = new Set<string>([`${bundle.publicJwk.x}:${bundle.publicJwk.y}`]);
    for (const candidate of [existingPrimary, ...existingRing]) {
      if (!candidate || !isValidStoredBundle(candidate, bundle.userId)) continue;
      const fp = `${candidate.publicJwk.x}:${candidate.publicJwk.y}`;
      if (seen.has(fp)) continue;
      seen.add(fp);
      merged.push(candidate);
      if (merged.length >= 25) break;
    }
    storage.setItem(`${KEYRING_STORAGE_PREFIX}${bundle.userId}`, JSON.stringify(merged));
  } catch {
    // Ignore quota failures
  }
}

export async function generateE2EEKeypair(userId: string): Promise<StoredE2EEKeypair> {
  const subtle = getSubtle();
  const keyPair = await subtle.generateKey(
    { name: 'ECDH', namedCurve: 'P-256' },
    true,
    ['deriveBits']
  );
  const [publicJwk, privateJwk] = await Promise.all([
    subtle.exportKey('jwk', keyPair.publicKey),
    subtle.exportKey('jwk', keyPair.privateKey),
  ]);
  const cleanPublic: JsonWebKey = {
    kty: publicJwk.kty,
    crv: publicJwk.crv,
    x: publicJwk.x,
    y: publicJwk.y,
    ext: true,
  };
  const bundle: StoredE2EEKeypair = {
    userId,
    publicJwk: cleanPublic,
    privateJwk,
    createdAt: new Date().toISOString(),
  };
  saveStoredE2EEKeys(bundle);
  return bundle;
}

/**
 * Derive an AES-256-GCM key from the user's account password using PBKDF2-SHA256
 * so the private E2EE keypair can be encrypted before syncing an optional backup blob.
 */
async function deriveBackupWrapKey(
  password: string,
  salt: Uint8Array,
  iterations: number,
  usage: 'encrypt' | 'decrypt'
): Promise<CryptoKey> {
  const subtle = getSubtle();
  const baseKey = await subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  return subtle.deriveKey(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt: salt as unknown as BufferSource,
      iterations,
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    [usage]
  );
}

/**
 * Encrypt an ECDH keypair client-side with the user's account password for multi-browser restore.
 */
export async function wrapE2EEKeypairWithPassword(
  bundle: StoredE2EEKeypair,
  password: string
): Promise<EncryptedE2eeBackup | null> {
  if (!password || !isValidStoredBundle(bundle, bundle.userId)) {
    return null;
  }
  const subtle = getSubtle();
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const aesKey = await deriveBackupWrapKey(
    password,
    salt,
    BACKUP_PBKDF2_ITERATIONS,
    'encrypt'
  );
  const plaintext = new TextEncoder().encode(
    JSON.stringify({
      v: 1,
      publicJwk: bundle.publicJwk,
      privateJwk: bundle.privateJwk,
      createdAt: bundle.createdAt,
    })
  );
  const encrypted = await subtle.encrypt(
    { name: 'AES-GCM', iv: iv as unknown as BufferSource },
    aesKey,
    plaintext
  );
  return {
    v: 1,
    alg: 'PBKDF2-AES-GCM',
    iterations: BACKUP_PBKDF2_ITERATIONS,
    saltB64: uint8ToBase64(salt),
    ivB64: uint8ToBase64(iv),
    ciphertextB64: uint8ToBase64(new Uint8Array(encrypted)),
  };
}

/**
 * Decrypt an encrypted ECDH keypair backup using the user's account password.
 */
export async function unwrapE2EEKeypairWithPassword(
  userId: string,
  password: string,
  rawBackup: EncryptedE2eeBackup | string | null | undefined
): Promise<StoredE2EEKeypair | null> {
  if (!userId || !password || !rawBackup) return null;
  try {
    const parsedBackup =
      typeof rawBackup === 'string' ? JSON.parse(rawBackup) : rawBackup;
    if (
      !parsedBackup ||
      typeof parsedBackup !== 'object' ||
      !parsedBackup.saltB64 ||
      !parsedBackup.ivB64 ||
      !parsedBackup.ciphertextB64
    ) {
      return null;
    }
    const iterations = Math.max(10000, Number(parsedBackup.iterations || BACKUP_PBKDF2_ITERATIONS));
    const salt = base64ToUint8(String(parsedBackup.saltB64));
    const iv = base64ToUint8(String(parsedBackup.ivB64));
    const cipherBytes = base64ToUint8(String(parsedBackup.ciphertextB64));
    const aesKey = await deriveBackupWrapKey(password, salt, iterations, 'decrypt');
    const decrypted = await getSubtle().decrypt(
      { name: 'AES-GCM', iv: iv as unknown as BufferSource },
      aesKey,
      cipherBytes as unknown as BufferSource
    );
    const payload = JSON.parse(new TextDecoder().decode(decrypted));
    const restored: StoredE2EEKeypair = {
      userId,
      publicJwk: payload?.publicJwk,
      privateJwk: payload?.privateJwk,
      createdAt: typeof payload?.createdAt === 'string' ? payload.createdAt : new Date().toISOString(),
    };
    return isValidStoredBundle(restored, userId) ? restored : null;
  } catch {
    return null;
  }
}

/**
 * Restore a password-wrapped server keypair (keeping any existing local keys in the keyring),
 * or provision + wrap the local keypair for multi-browser / post-cookie-clear decryption.
 */
export async function restoreOrProvisionE2EEKeysWithPassword(params: {
  userId: string;
  password: string;
  serverPublicKey?: JsonWebKey | null;
  serverKeyBackup?: EncryptedE2eeBackup | string | null;
}): Promise<{
  bundle: StoredE2EEKeypair;
  e2eePublicKey: JsonWebKey;
  e2eeKeyBackup: EncryptedE2eeBackup | null;
  needsServerSync: boolean;
}> {
  const { userId, password, serverPublicKey, serverKeyBackup } = params;
  if (serverKeyBackup && password) {
    const unwrapped = await unwrapE2EEKeypairWithPassword(userId, password, serverKeyBackup);
    if (unwrapped) {
      saveStoredE2EEKeys(unwrapped);
      return {
        bundle: unwrapped,
        e2eePublicKey: unwrapped.publicJwk,
        e2eeKeyBackup: null,
        needsServerSync: !doEcPublicKeysMatch(serverPublicKey, unwrapped.publicJwk),
      };
    }
  }

  // Prefer the local key that matches the account's published key so other browsers keep working.
  let local = findStoredE2EEKeyForPublicKey(userId, serverPublicKey) || getStoredE2EEKeys(userId);
  if (!local) {
    local = await generateE2EEKeypair(userId);
  } else {
    saveStoredE2EEKeys(local);
  }
  const e2eeKeyBackup = password ? await wrapE2EEKeypairWithPassword(local, password) : null;
  return {
    bundle: local,
    e2eePublicKey: local.publicJwk,
    e2eeKeyBackup,
    needsServerSync: !doEcPublicKeysMatch(serverPublicKey, local.publicJwk) || Boolean(e2eeKeyBackup),
  };
}

/**
 * Unlock a locked browser: decrypt the account's password-wrapped key backup and store it locally.
 * Returns null when the password is wrong or no backup exists.
 */
export async function unlockE2EEKeysWithPassword(
  userId: string,
  password: string,
  serverKeyBackup: EncryptedE2eeBackup | string | null | undefined
): Promise<StoredE2EEKeypair | null> {
  const restored = await unwrapE2EEKeypairWithPassword(userId, password, serverKeyBackup);
  if (restored) {
    saveStoredE2EEKeys(restored);
  }
  return restored;
}

/**
 * Start a fresh encryption key for the account (used when no backup can be restored).
 * Older messages encrypted to the previous key stay unreadable; new messages work on every
 * browser that signs in with the password afterwards.
 */
export async function rekeyE2EEWithPassword(
  userId: string,
  password: string
): Promise<{ bundle: StoredE2EEKeypair; e2eeKeyBackup: EncryptedE2eeBackup | null }> {
  const bundle = await generateE2EEKeypair(userId);
  const e2eeKeyBackup = password ? await wrapE2EEKeypairWithPassword(bundle, password) : null;
  return { bundle, e2eeKeyBackup };
}

/**
 * Find a locally stored keypair (primary or keyring) whose public key matches `publicJwk`.
 */
export function findStoredE2EEKeyForPublicKey(
  userId: string,
  publicJwk: JsonWebKey | null | undefined
): StoredE2EEKeypair | null {
  if (!userId || !isValidEcPublicJwk(publicJwk)) return null;
  for (const entry of getStoredE2EEKeyring(userId)) {
    if (doEcPublicKeysMatch(entry.publicJwk, publicJwk)) return entry;
  }
  return null;
}

export interface EnsureE2EEKeysResult {
  /** The keypair this browser should use, or null when it is locked. */
  bundle: StoredE2EEKeypair | null;
  /** True when the server's published public key must be updated to `bundle.publicJwk`. */
  needsServerSync: boolean;
  /**
   * True when the account already publishes a key this browser does not hold. The browser must
   * restore the key (password unlock) instead of silently replacing it, because replacing it
   * makes every message encrypted to the account's real key unreadable on the other browsers.
   */
  locked: boolean;
}

/**
 * Resolve the E2EE keypair for this browser.
 * - Server key present + matching local key (primary or keyring) -> use it.
 * - Server key present + no matching local key -> locked (never overwrite the account key).
 * - No server key yet -> reuse/generate a local key and publish it.
 * Serialized with a per-userId mutex so concurrent callers never race to create duplicate keys.
 */
export async function ensureUserE2EEKeys(
  userId: string,
  serverPublicKey?: JsonWebKey | null
): Promise<EnsureE2EEKeysResult> {
  const inFlight = inFlightEnsureMap.get(userId);
  if (inFlight) {
    return inFlight;
  }

  const run = (async (): Promise<EnsureE2EEKeysResult> => {
    if (isValidEcPublicJwk(serverPublicKey)) {
      const match = findStoredE2EEKeyForPublicKey(userId, serverPublicKey);
      if (match) {
        if (!doEcPublicKeysMatch(getStoredE2EEKeys(userId)?.publicJwk, match.publicJwk)) {
          saveStoredE2EEKeys(match);
        }
        return { bundle: match, needsServerSync: false, locked: false };
      }
      return { bundle: null, needsServerSync: false, locked: true };
    }
    let existing = getStoredE2EEKeys(userId);
    if (!existing) {
      existing = await generateE2EEKeypair(userId);
    }
    return { bundle: existing, needsServerSync: true, locked: false };
  })();

  inFlightEnsureMap.set(userId, run);
  try {
    return await run;
  } finally {
    if (inFlightEnsureMap.get(userId) === run) {
      inFlightEnsureMap.delete(userId);
    }
  }
}

async function deriveConversationAesKey(
  myPrivateJwk: JsonWebKey,
  peerPublicJwk: JsonWebKey,
  salt: Uint8Array,
  usage: 'encrypt' | 'decrypt'
): Promise<CryptoKey> {
  const subtle = getSubtle();
  const [privKey, pubKey] = await Promise.all([
    subtle.importKey('jwk', myPrivateJwk, { name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveBits']),
    subtle.importKey('jwk', peerPublicJwk, { name: 'ECDH', namedCurve: 'P-256' }, false, []),
  ]);
  const sharedBits = await subtle.deriveBits(
    { name: 'ECDH', public: pubKey },
    privKey,
    256
  );
  const hkdfKey = await subtle.importKey('raw', sharedBits, 'HKDF', false, ['deriveKey']);
  return subtle.deriveKey(
    {
      name: 'HKDF',
      hash: 'SHA-256',
      salt: salt as unknown as BufferSource,
      info: HKDF_INFO as unknown as BufferSource,
    },
    hkdfKey,
    { name: 'AES-GCM', length: 256 },
    false,
    [usage]
  );
}

export interface EncryptedDmEnvelope {
  encryptedPayloadJson: string;
  iv: string;
  senderPubJwk: string;
  recipientPubJwk: string;
}

/**
 * Encrypt a DM payload client-side so only sender & recipient private keys can decrypt it.
 */
export async function encryptDirectMessageEnvelope(params: {
  senderPrivateJwk: JsonWebKey;
  senderPublicJwk: JsonWebKey;
  recipientPublicJwk: JsonWebKey;
  payload: DecryptedDmPayload;
}): Promise<EncryptedDmEnvelope> {
  const subtle = getSubtle();
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const aesKey = await deriveConversationAesKey(
    params.senderPrivateJwk,
    params.recipientPublicJwk,
    salt,
    'encrypt'
  );
  const encoded = new TextEncoder().encode(JSON.stringify(params.payload));
  const cipherBuffer = await subtle.encrypt(
    { name: 'AES-GCM', iv: iv as unknown as BufferSource },
    aesKey,
    encoded
  );
  const ciphertextB64 = uint8ToBase64(new Uint8Array(cipherBuffer));
  const saltB64 = uint8ToBase64(salt);
  const ivB64 = uint8ToBase64(iv);

  return {
    encryptedPayloadJson: JSON.stringify({
      v: 1,
      alg: 'ECDH-P256-HKDF-AES-GCM',
      ciphertextB64,
      saltB64,
    }),
    iv: ivB64,
    senderPubJwk: JSON.stringify(params.senderPublicJwk),
    recipientPubJwk: JSON.stringify(params.recipientPublicJwk),
  };
}

async function tryDecryptWithKey(
  myPrivateJwk: JsonWebKey,
  peerPubJwk: JsonWebKey,
  salt: Uint8Array,
  iv: Uint8Array,
  cipherBytes: Uint8Array
): Promise<DecryptedDmPayload | null> {
  try {
    const aesKey = await deriveConversationAesKey(myPrivateJwk, peerPubJwk, salt, 'decrypt');
    const plainBuffer = await getSubtle().decrypt(
      { name: 'AES-GCM', iv: iv as unknown as BufferSource },
      aesKey,
      cipherBytes as unknown as BufferSource
    );
    const decoded = new TextDecoder().decode(plainBuffer);
    const parsed = JSON.parse(decoded);
    const reply = parsed?.replyTo;
    const fwd = parsed?.forwarded;
    return {
      v: Number(parsed?.v || 1),
      text: typeof parsed?.text === 'string' ? parsed.text : '',
      attachments: Array.isArray(parsed?.attachments) ? parsed.attachments : [],
      replyTo:
        reply && typeof reply === 'object' && typeof reply.messageId === 'string'
          ? {
              messageId: reply.messageId,
              preview: typeof reply.preview === 'string' ? reply.preview.slice(0, 200) : '',
              fromSelf: Boolean(reply.fromSelf),
              authorLabel: typeof reply.authorLabel === 'string' ? reply.authorLabel.slice(0, 60) : undefined,
            }
          : null,
      // Forwarded messages carry ONLY the original timestamp — never sender identity.
      forwarded:
        fwd && typeof fwd === 'object' && typeof fwd.originalCreatedAt === 'string'
          ? { originalCreatedAt: fwd.originalCreatedAt }
          : null,
      decryptError: null,
    };
  } catch {
    return null;
  }
}

/**
 * Decrypt a DM envelope client-side using the local user's private ECDH key (and local keyring fallback).
 */
export async function decryptDirectMessageEnvelope(
  myPrivateJwk: JsonWebKey,
  myUserId: string,
  record: {
    senderId: string;
    senderPubJwk: string;
    recipientPubJwk?: string | null;
    encryptedPayloadJson: string;
    iv: string;
  },
  extraKeyring?: StoredE2EEKeypair[]
): Promise<DecryptedDmPayload> {
  try {
    const envelope = JSON.parse(record.encryptedPayloadJson || '{}');
    if (!envelope?.ciphertextB64 || !envelope?.saltB64 || !record.iv) {
      return { v: 1, text: '[Malformed encrypted message]', decryptError: 'corrupted' };
    }
    const isSender = record.senderId === myUserId;
    const peerPubRaw = isSender ? record.recipientPubJwk : record.senderPubJwk;
    const myRecordedPubRaw = isSender ? record.senderPubJwk : record.recipientPubJwk;
    const peerPubJwk = JSON.parse(peerPubRaw || '{}');
    if (!isValidEcPublicJwk(peerPubJwk)) {
      return { v: 1, text: '[Missing peer E2EE public key]', decryptError: 'key_mismatch' };
    }
    let myRecordedPubJwk: JsonWebKey | null = null;
    try {
      const parsedMyPub = JSON.parse(myRecordedPubRaw || 'null');
      if (isValidEcPublicJwk(parsedMyPub)) myRecordedPubJwk = parsedMyPub;
    } catch {
      myRecordedPubJwk = null;
    }

    const salt = base64ToUint8(String(envelope.saltB64));
    const iv = base64ToUint8(String(record.iv));
    const cipherBytes = base64ToUint8(String(envelope.ciphertextB64));

    const candidates: JsonWebKey[] = [];
    const seenD = new Set<string>();
    const addCandidate = (priv: JsonWebKey | null | undefined) => {
      if (!priv || typeof priv.d !== 'string') return;
      if (seenD.has(priv.d)) return;
      seenD.add(priv.d);
      candidates.push(priv);
    };

    const ringSources = [...(extraKeyring || []), ...getStoredE2EEKeyring(myUserId)];
    if (myRecordedPubJwk) {
      for (const entry of ringSources) {
        if (doEcPublicKeysMatch(entry.publicJwk, myRecordedPubJwk)) {
          addCandidate(entry.privateJwk);
        }
      }
    }
    addCandidate(myPrivateJwk);
    for (const entry of ringSources) {
      addCandidate(entry.privateJwk);
    }

    for (const priv of candidates) {
      const result = await tryDecryptWithKey(priv, peerPubJwk, salt, iv, cipherBytes);
      if (result) {
        return result;
      }
    }

    return {
      v: 1,
      text: KEY_MISMATCH_TEXT,
      attachments: [],
      decryptError: 'key_mismatch',
    };
  } catch {
    return {
      v: 1,
      text: KEY_MISMATCH_TEXT,
      attachments: [],
      decryptError: 'key_mismatch',
    };
  }
}
