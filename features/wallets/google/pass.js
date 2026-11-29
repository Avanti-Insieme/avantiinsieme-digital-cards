// features/wallets/google/pass.js
// Google Wallet integration for digital business cards

import { google } from 'googleapis';

// Initialize Google Wallet client
const initializeGoogleWallet = () => {
  const serviceAccountJson = process.env.GOOGLE_WALLET_SERVICE_ACCOUNT_JSON;

  if (!serviceAccountJson) {
    throw new Error('GOOGLE_WALLET_SERVICE_ACCOUNT_JSON not configured');
  }

  const serviceAccount = JSON.parse(serviceAccountJson);

  const auth = new google.auth.GoogleAuth({
    credentials: serviceAccount,
    scopes: ['https://www.googleapis.com/auth/wallet_object.issuer'],
  });

  return auth;
};

// Generate Google Wallet pass class JSON
export const generateWalletClass = (card) => {
  const classId = `3388000000022892031.avanti_card_${card.id}`;

  return {
    id: classId,
    issuerName: 'Avanti',
    reviewStatus: 'UNDER_REVIEW',
    cardPresenterStyle: 'TILT_INTERACTION',
    hexBackgroundColor: card.bgColor || '#336fcc',
    textModulesData: [
      {
        header: 'Card Information',
        body: `${card.name} - ${card.title || 'Professional'}`,
      },
      {
        header: 'Contact',
        body: `${card.email}\n${card.phone || 'Contact via email'}`,
      },
    ],
    infoModuleData: {
      labelValueRows: [
        {
          columns: [
            {
              label: 'Company',
              value: card.company || 'Avanti',
            },
          ],
        },
        {
          columns: [
            {
              label: 'Website',
              value: card.website || 'avanti.cards',
            },
          ],
        },
      ],
    },
  };
};

// Generate Google Wallet pass object JSON
export const generateWalletObject = (card, classId) => {
  const objectId = `3388000000022892031.${card.id}_${Date.now()}`;

  return {
    id: objectId,
    classId: classId,
    state: 'ACTIVE',
    customData: JSON.stringify({
      cardId: card.id,
      slug: card.slug,
      userId: card.userId,
    }),
    textModulesData: [
      {
        header: 'About',
        body: `View full card at avanti.cards/${card.slug}`,
      },
    ],
    barcode: {
      type: 'QR_CODE',
      value: `https://avanti.cards/${card.slug}`,
      alternateText: `avanti.cards/${card.slug}`,
    },
  };
};

// Create or update Google Wallet pass
export const createGoogleWalletPass = async (card) => {
  try {
    if (!card.id || !card.name || !card.email) {
      throw new Error('Card missing required fields');
    }

    const auth = initializeGoogleWallet();
    const walletobjects = google.walletobjects({
      version: 'v1',
      auth,
    });

    // Class ID
    const classId = `3388000000022892031.avanti_card_${card.id}`;
    const objectId = `3388000000022892031.${card.id}_${Date.now()}`;

    // Generate class and object
    const walletClass = generateWalletClass(card);
    const walletObject = generateWalletObject(card, classId);

    // Create or update class
    try {
      await walletobjects.genericobject.get({
        resourceId: classId,
      });
      // Class exists, skip creation
    } catch (error) {
      // Class doesn't exist, create it
      await walletobjects.genericclass.insert({
        requestBody: walletClass,
      });
    }

    // Create object
    const response = await walletobjects.genericobject.insert({
      requestBody: walletObject,
    });

    // Generate save link
    const saveUrl = `https://pay.google.com/gp/v/save/${response.data.id}`;

    return {
      success: true,
      passId: response.data.id,
      classId: classId,
      saveUrl: saveUrl,
    };
  } catch (error) {
    console.error('Create Google Wallet pass error:', error);
    return {
      success: false,
      error: error.message,
    };
  }
};
