// features/wallets/apple/pass.js
// Apple Wallet (.pkpass) generation and signing

import crypto from 'crypto';
import { SITE_HOST } from '@/lib/site';

// Generate pass.json (core pass data)
export const generatePassJson = (card) => {
  const passJson = {
    formatVersion: 1,
    passTypeIdentifier: `pass.com.avantiinsieme.card`,
    teamIdentifier: process.env.APPLE_WALLET_TEAM_ID,
    serialNumber: card.id,
    authenticationToken: crypto.randomBytes(32).toString('hex'),
    
    // Pass information
    pass: {
      description: `${card.name}'s Business Card`,
    },
    
    // Barcode (slug for scanning/verification)
    barcodes: [
      {
        format: 'PKBarcodeFormatQR',
        message: card.slug,
        messageEncoding: 'iso-8859-1',
        altText: `${SITE_HOST}/cards/${card.slug}`,
      },
    ],

    // Generic pass layout
    generic: {
      headerFields: [
        {
          key: 'name',
          label: 'Name',
          value: card.name,
        },
      ],
      primaryFields: [
        {
          key: 'title',
          label: 'Title',
          value: card.title || 'Business Professional',
        },
        {
          key: 'company',
          label: 'Company',
          value: card.company || 'Avanti',
        },
      ],
      secondaryFields: [
        {
          key: 'email',
          label: 'Email',
          value: card.email,
        },
        {
          key: 'phone',
          label: 'Phone',
          value: card.phone || 'Contact via card',
        },
      ],
      auxiliaryFields: [
        {
          key: 'website',
          label: 'Website',
          value: card.website || SITE_HOST,
        },
      ],
      backFields: [
        {
          key: 'address',
          label: 'Address',
          value: card.address || 'Toronto, ON Canada',
        },
      ],
    },

    // Apple Wallet styling
    backgroundColor: `rgb(${card.bgColor || '51,119,204'})`,
    foregroundColor: `rgb(${card.fgColor || '255,255,255'})`,
    labelColor: `rgb(${card.labelColor || '230,230,230'})`,

    // Share and expiration
    expirationDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
    voided: false,
  };

  return passJson;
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

// Build complete .pkpass file
export const buildPkpass = async (card) => {
  try {
    const passJson = generatePassJson(card);

    // Load icon (placeholder base64 or actual image)
    const iconBase64 = card.iconUrl || 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

    // Create file set for .pkpass
    const files = {
      'pass.json': JSON.stringify(passJson, null, 2),
      'icon.png': Buffer.from(iconBase64, 'base64'),
      'logo.png': Buffer.from(iconBase64, 'base64'),
    };

    // Create manifest
    const manifest = await createManifest(files);
    files['manifest.json'] = JSON.stringify(manifest);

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
