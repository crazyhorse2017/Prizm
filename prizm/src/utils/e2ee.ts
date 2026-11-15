/**
 * Prizm Client-Side End-to-End Encryption (E2EE) Utility
 * Uses Web Crypto API: ECDH (P-256) key exchange -> HKDF (SHA-256) -> AES-GCM (256-bit).
 * Plaintext messages and shared media payloads are encrypted/decrypted exclusively on user devices.
 */

import type { DecryptedDmPayload } from '../types/prizm.ts';

export interface StoredE2EEKeypair {
  userId: string;
  publicJwk: JsonWebKey;
  privateJwk: JsonWebKey;
  createdAt: string;
}

const KEY_STORAGE_PREFIX = 'prizm_e2ee_keypair_v1:';
const HKDF_INFO = new TextEncoder().encode('prizm-dm-e2ee-v1');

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

export function getStoredE2EEKeys(userId: string): StoredE2EEKeypair | null {
  if (!userId) return null;
  const storage = getStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(`${KEY_STORAGE_PREFIX}${userId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      parsed.userId === userId &&
      isValidEcPublicJwk(parsed.publicJwk) &&
      parsed.privateJwk &&
      typeof parsed.privateJwk.d === 'string'
    ) {
      return parsed as StoredE2EEKeypair;
    }
  } catch {
    // Corrupted cache ignored
  }
  return null;
}

export function saveStoredE2EEKeys(bundle: StoredE2EEKeypair): void {
  const storage = getStorage();
  if (!storage || !bundle?.userId) return;
  try {
    storage.setItem(`${KEY_STORAGE_PREFIX}${bundle.userId}`, JSON.stringify(bundle));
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
 * Return existing local E2EE keypair for userId or generate a new one.
 * Reports whether the server's public key needs to be synced.
 */
export async function ensureUserE2EEKeys(
  userId: string,
  serverPublicKey?: JsonWebKey | null
): Promise<{
  bundle: StoredE2EEKeypair;
  needsServerSync: boolean;
}> {
  let existing = getStoredE2EEKeys(userId);
  if (!existing) {
    existing = await generateE2EEKeypair(userId);
    return { bundle: existing, needsServerSync: true };
  }
  const serverMatches = Boolean(
    serverPublicKey &&
      isValidEcPublicJwk(serverPublicKey) &&
      serverPublicKey.x === existing.publicJwk.x &&
      serverPublicKey.y === existing.publicJwk.y
  );
  return { bundle: existing, needsServerSync: !serverMatches };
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

/**
 * Decrypt a DM envelope client-side using the local user's private ECDH key.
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
  }
): Promise<DecryptedDmPayload> {
  try {
    const envelope = JSON.parse(record.encryptedPayloadJson || '{}');
    if (!envelope?.ciphertextB64 || !envelope?.saltB64 || !record.iv) {
      return { v: 1, text: '[Malformed encrypted message]' };
    }
    const peerPubRaw = record.senderId === myUserId ? record.recipientPubJwk : record.senderPubJwk;
    const peerPubJwk = JSON.parse(peerPubRaw || '{}');
    if (!isValidEcPublicJwk(peerPubJwk)) {
      return { v: 1, text: '[Missing peer E2EE public key]' };
    }
    const salt = base64ToUint8(String(envelope.saltB64));
    const iv = base64ToUint8(String(record.iv));
    const cipherBytes = base64ToUint8(String(envelope.ciphertextB64));
    const aesKey = await deriveConversationAesKey(myPrivateJwk, peerPubJwk, salt, 'decrypt');
    const plainBuffer = await getSubtle().decrypt(
      { name: 'AES-GCM', iv: iv as unknown as BufferSource },
      aesKey,
      cipherBytes as unknown as BufferSource
    );
    const decoded = new TextDecoder().decode(plainBuffer);
    const parsed = JSON.parse(decoded);
    return {
      v: Number(parsed?.v || 1),
      text: typeof parsed?.text === 'string' ? parsed.text : '',
      attachments: Array.isArray(parsed?.attachments) ? parsed.attachments : [],
    };
  } catch {
    return {
      v: 1,
      text: '[Encrypted with a different device key — unlock or send new message]',
      attachments: [],
    };
  }
}
