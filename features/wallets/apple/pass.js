// features/wallets/apple/pass.js
// Apple Wallet (.pkpass) generation and signing.
//
// Required environment:
//   APPLE_WALLET_TEAM_ID            Team identifier (the OU in the pass certificate), e.g. F242JWJ7DL
//   APPLE_WALLET_P12_PASSWORD       Password set when the .p12 was exported
// Optional:
//   APPLE_WALLET_PASS_TYPE_ID       Defaults to pass.ca.avantiinsieme.digitalcard
//   APPLE_WALLET_P12_PATH           Defaults to /run/secrets/avanti-cards.p12
//   APPLE_WALLET_WWDR_PATH          Defaults to /run/secrets/AppleWWDRCAG4.cer

import crypto from 'crypto';
import fs from 'node:fs';
import forge from 'node-forge';
import { SITE_HOST, SITE_URL } from '@/lib/site';

const DEFAULT_PASS_TYPE_ID = 'pass.ca.avantiinsieme.digitalcard';
const DEFAULT_P12_PATH = '/run/secrets/avanti-cards.p12';
const DEFAULT_WWDR_PATH = '/run/secrets/AppleWWDRCAG4.cer';

let signingMaterial = null;

// Loads the pass certificate, its private key, and Apple's WWDR intermediate.
// Cached after the first successful load.
export function loadSigningMaterial() {
  if (signingMaterial) return signingMaterial;

  const p12Path = process.env.APPLE_WALLET_P12_PATH || DEFAULT_P12_PATH;
  const wwdrPath = process.env.APPLE_WALLET_WWDR_PATH || DEFAULT_WWDR_PATH;
  const password = process.env.APPLE_WALLET_P12_PASSWORD ?? '';

  if (!fs.existsSync(p12Path)) throw new Error(`Apple Wallet certificate not found at ${p12Path}`);
  if (!fs.existsSync(wwdrPath)) throw new Error(`Apple WWDR certificate not found at ${wwdrPath}`);

  const p12 = forge.pkcs12.pkcs12FromAsn1(
    forge.asn1.fromDer(fs.readFileSync(p12Path).toString('binary')),
    password
  );

  const certBags = p12.getBags({ bagType: forge.pki.oids.certBag })[forge.pki.oids.certBag] || [];
  const keyBags =
    p12.getBags({ bagType: forge.pki.oids.pkcs8ShroudedKeyBag })[forge.pki.oids.pkcs8ShroudedKeyBag] ||
    p12.getBags({ bagType: forge.pki.oids.keyBag })[forge.pki.oids.keyBag] ||
    [];

  if (!certBags.length || !keyBags.length || !keyBags[0].key) {
    throw new Error('Apple Wallet .p12 must contain a certificate and its private key');
  }

  const wwdr = forge.pki.certificateFromAsn1(
    forge.asn1.fromDer(fs.readFileSync(wwdrPath).toString('binary'))
  );

  signingMaterial = { cert: certBags[0].cert, key: keyBags[0].key, wwdr };
  return signingMaterial;
}

// Produces the detached PKCS#7 signature that Wallet checks against manifest.json.
export function signManifest(manifestJson) {
  const { cert, key, wwdr } = loadSigningMaterial();

  const p7 = forge.pkcs7.createSignedData();
  p7.content = forge.util.createBuffer(manifestJson, 'utf8');
  p7.addCertificate(cert);
  p7.addCertificate(wwdr);
  p7.addSigner({
    key,
    certificate: cert,
    digestAlgorithm: forge.pki.oids.sha256,
    authenticatedAttributes: [
      { type: forge.pki.oids.contentType, value: forge.pki.oids.data },
      { type: forge.pki.oids.messageDigest },
      { type: forge.pki.oids.signingTime, value: new Date() },
    ],
  });
  p7.sign({ detached: true });

  return Buffer.from(forge.asn1.toDer(p7.toAsn1()).getBytes(), 'binary');
}

// Generate pass.json (core pass data)
export const generatePassJson = (card) => {
  const passTypeIdentifier = process.env.APPLE_WALLET_PASS_TYPE_ID || DEFAULT_PASS_TYPE_ID;
  const cardUrl = `${SITE_URL}/cards/${card.slug}`;

  return {
    formatVersion: 1,
    passTypeIdentifier,
    teamIdentifier: process.env.APPLE_WALLET_TEAM_ID,
    serialNumber: card.id,
    authenticationToken: crypto.randomBytes(32).toString('hex'),
    organizationName: 'Avanti',
    description: `${card.name}'s Business Card`,

    // The QR code opens the public card page.
    barcodes: [
      {
        format: 'PKBarcodeFormatQR',
        message: cardUrl,
        messageEncoding: 'iso-8859-1',
        altText: `${SITE_HOST}/cards/${card.slug}`,
      },
    ],

    generic: {
      headerFields: [{ key: 'name', label: 'Name', value: card.name }],
      primaryFields: [
        { key: 'title', label: 'Title', value: card.title || 'Business Professional' },
        { key: 'company', label: 'Company', value: card.company || 'Avanti' },
      ],
      secondaryFields: [
        { key: 'email', label: 'Email', value: card.email },
        { key: 'phone', label: 'Phone', value: card.phone || 'Contact via card' },
      ],
      auxiliaryFields: [
        { key: 'website', label: 'Website', value: card.website || SITE_HOST },
      ],
      backFields: [
        { key: 'address', label: 'Address', value: card.address || 'Toronto, ON Canada' },
      ],
    },

    backgroundColor: `rgb(${card.bgColor || '51,119,204'})`,
    foregroundColor: `rgb(${card.fgColor || '255,255,255'})`,
    labelColor: `rgb(${card.labelColor || '230,230,230'})`,

    expirationDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
    voided: false,
  };
};

// Create manifest (SHA1 hashes of all files)
export const createManifest = async (files) => {
  const manifest = {};

  for (const [filename, content] of Object.entries(files)) {
    const hash = crypto
      .createHash('sha1')
      .update(typeof content === 'string' ? content : Buffer.from(content))
      .digest('hex');
    manifest[filename] = hash;
  }

  return manifest;
};

// Build the signed file set for a .pkpass. Throws if signing is not configured,
// because Wallet rejects unsigned passes.
export const buildPkpass = async (card) => {
  try {
    const passJson = generatePassJson(card);
    if (!passJson.teamIdentifier) {
      throw new Error('APPLE_WALLET_TEAM_ID is not configured');
    }

    // Placeholder icon. Replace with real 29x29 / 58x58 / 87x87 artwork.
    const iconBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

    const files = {
      'pass.json': JSON.stringify(passJson, null, 2),
      'icon.png': Buffer.from(iconBase64, 'base64'),
      'logo.png': Buffer.from(iconBase64, 'base64'),
    };

    const manifest = await createManifest(files);
    const manifestJson = JSON.stringify(manifest);
    files['manifest.json'] = manifestJson;
    files['signature'] = signManifest(manifestJson);

    return files;
  } catch (error) {
    console.error('Error building pkpass:', error);
    throw error;
  }
};

// Main function: Generate complete .pkpass for a card
export const generateAppleWalletPass = async (card) => {
  try {
    if (!card.id || !card.name || !card.email) {
      throw new Error('Card missing required fields: id, name, email');
    }

    const files = await buildPkpass(card);

    return {
      success: true,
      files,
      filename: `${card.slug}-pass.pkpass`,
      mimeType: 'application/vnd.apple.pkpass',
    };
  } catch (error) {
    console.error('Generate Apple Wallet pass error:', error);
    return {
      success: false,
      error: error.message,
    };
  }
};
