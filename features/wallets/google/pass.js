// features/wallets/google/pass.js
// Google Wallet: one generic class for all Avanti cards, one object per card,
// and a signed "save to wallet" JWT.
//
// Required environment:
//   GOOGLE_WALLET_ISSUER_ID              Issuer ID from the Google Pay & Wallet Console
//   GOOGLE_WALLET_SERVICE_ACCOUNT_JSON   Service account key: raw JSON or base64 of it
// Optional:
//   GOOGLE_WALLET_ORIGINS                Comma-separated origins for the save link (default: APP_URL)

import crypto from 'node:crypto';
import { google } from 'googleapis';
import { SITE_URL, SITE_HOST } from '@/lib/site';

const CLASS_SUFFIX = 'avanti_business_card';
const WALLET_SCOPE = 'https://www.googleapis.com/auth/wallet_object.issuer';

export function loadServiceAccount() {
  const raw = process.env.GOOGLE_WALLET_SERVICE_ACCOUNT_JSON;
  if (!raw) throw new Error('GOOGLE_WALLET_SERVICE_ACCOUNT_JSON is not configured');

  const text = raw.trim().startsWith('{') ? raw : Buffer.from(raw.trim(), 'base64').toString('utf8');
  const serviceAccount = JSON.parse(text);
  if (!serviceAccount.client_email || !serviceAccount.private_key) {
    throw new Error('Service account JSON is missing client_email or private_key');
  }
  return serviceAccount;
}

export function loadIssuerId() {
  const issuerId = process.env.GOOGLE_WALLET_ISSUER_ID?.trim();
  if (!issuerId) throw new Error('GOOGLE_WALLET_ISSUER_ID is not configured');
  return issuerId;
}

function allowedOrigins() {
  return (process.env.GOOGLE_WALLET_ORIGINS || SITE_URL)
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

function walletClient(serviceAccount) {
  const auth = new google.auth.GoogleAuth({
    credentials: serviceAccount,
    scopes: [WALLET_SCOPE],
  });
  return google.walletobjects({ version: 'v1', auth });
}

// The shared class: one per issuer, not one per card.
export const generateWalletClass = (classId) => ({
  id: classId,
  issuerName: 'Avanti',
  reviewStatus: 'UNDER_REVIEW',
  hexBackgroundColor: '#336fcc',
});

// The per-card fields. Used for both insert and patch.
export const generateWalletFields = (card) => ({
  cardTitle: { defaultValue: { language: 'en-US', value: 'Avanti Business Card' } },
  header: { defaultValue: { language: 'en-US', value: card.name } },
  subheader: { defaultValue: { language: 'en-US', value: card.title || 'Professional' } },
  textModulesData: [
    { header: 'Contact', body: `${card.email}${card.phone ? `\n${card.phone}` : ''}` },
    { header: 'Company', body: card.company || 'Avanti' },
  ],
  barcode: {
    type: 'QR_CODE',
    value: `${SITE_URL}/cards/${card.slug}`,
    alternateText: `${SITE_HOST}/cards/${card.slug}`,
  },
});

export const generateWalletObject = (card, objectId, classId) => ({
  id: objectId,
  classId,
  state: 'ACTIVE',
  ...generateWalletFields(card),
});

// Google's save links carry a JWT signed with the service account key.
export function signSaveToken(serviceAccount, objectId, now = Math.floor(Date.now() / 1000)) {
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');

  const header = { alg: 'RS256', typ: 'JWT' };
  const claims = {
    iss: serviceAccount.client_email,
    aud: 'google',
    typ: 'savetowallet',
    iat: now,
    origins: allowedOrigins(),
    payload: { genericObjects: [{ id: objectId }] },
  };

  const unsigned = `${encode(header)}.${encode(claims)}`;
  const signature = crypto
    .createSign('RSA-SHA256')
    .update(unsigned)
    .sign(serviceAccount.private_key, 'base64url');

  return `${unsigned}.${signature}`;
}

const statusOf = (error) => error?.code ?? error?.response?.status;

async function ensureClass(wallet, classId) {
  try {
    await wallet.genericclass.get({ resourceId: classId });
  } catch (error) {
    if (statusOf(error) !== 404) throw error;
    await wallet.genericclass.insert({ requestBody: generateWalletClass(classId) });
  }
}

// Creates the card's wallet object, or refreshes it if it already exists,
// and returns a save link.
export const createGoogleWalletPass = async (card) => {
  try {
    if (!card.id || !card.name || !card.email) {
      throw new Error('Card missing required fields');
    }

    const serviceAccount = loadServiceAccount();
    const issuerId = loadIssuerId();
    const wallet = walletClient(serviceAccount);

    const classId = `${issuerId}.${CLASS_SUFFIX}`;
    const objectId = `${issuerId}.${card.id}`;

    await ensureClass(wallet, classId);

    try {
      await wallet.genericobject.insert({
        requestBody: generateWalletObject(card, objectId, classId),
      });
    } catch (error) {
      // 409: this card already has an object. Refresh its details instead.
      if (statusOf(error) !== 409) throw error;
      await wallet.genericobject.patch({
        resourceId: objectId,
        requestBody: generateWalletFields(card),
      });
    }

    const token = signSaveToken(serviceAccount, objectId);

    return {
      success: true,
      passId: objectId,
      classId,
      saveUrl: `https://pay.google.com/gp/v/save/${token}`,
    };
  } catch (error) {
    console.error('Create Google Wallet pass error:', error);
    return { success: false, error: error.message };
  }
};
