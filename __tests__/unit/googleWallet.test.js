// Tests the real Google Wallet module with the Google API mocked.
jest.mock('googleapis', () => {
  const wallet = {
    genericclass: { get: jest.fn(), insert: jest.fn() },
    genericobject: { insert: jest.fn(), patch: jest.fn() },
  };
  return {
    google: {
      auth: { GoogleAuth: jest.fn() },
      walletobjects: jest.fn(() => wallet),
      __wallet: wallet,
    },
  };
});

const crypto = require('node:crypto');
const { google } = require('googleapis');
const wallet = google.__wallet;
const {
  createGoogleWalletPass,
  signSaveToken,
  loadServiceAccount,
} = require('@/features/wallets/google/pass');

const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const serviceAccount = {
  client_email: 'wallet@test-project.iam.gserviceaccount.com',
  private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }),
};

const card = {
  id: 'card123',
  slug: 'jane-doe',
  name: 'Jane Doe',
  title: 'Designer',
  company: 'Acme',
  email: 'jane@example.com',
  phone: null,
};

const notFound = Object.assign(new Error('not found'), { code: 404 });
const conflict = Object.assign(new Error('exists'), { code: 409 });

beforeEach(() => {
  jest.clearAllMocks();
  process.env.GOOGLE_WALLET_ISSUER_ID = '3388000000012345678';
  process.env.GOOGLE_WALLET_SERVICE_ACCOUNT_JSON = JSON.stringify(serviceAccount);
  process.env.GOOGLE_WALLET_ORIGINS = 'https://cards.avantiinsieme.ca';
  wallet.genericclass.get.mockResolvedValue({});
  wallet.genericobject.insert.mockResolvedValue({ data: {} });
});

describe('service account loading', () => {
  it('accepts base64-encoded JSON', () => {
    process.env.GOOGLE_WALLET_SERVICE_ACCOUNT_JSON = Buffer.from(JSON.stringify(serviceAccount)).toString('base64');
    expect(loadServiceAccount().client_email).toBe(serviceAccount.client_email);
  });

  it('throws when the key is missing', () => {
    delete process.env.GOOGLE_WALLET_SERVICE_ACCOUNT_JSON;
    expect(() => loadServiceAccount()).toThrow('not configured');
  });
});

describe('createGoogleWalletPass', () => {
  it('returns a save link whose JWT verifies with the service account key', async () => {
    const result = await createGoogleWalletPass(card);
    expect(result.success).toBe(true);

    const prefix = 'https://pay.google.com/gp/v/save/';
    expect(result.saveUrl.startsWith(prefix)).toBe(true);

    const [header, claims, signature] = result.saveUrl.slice(prefix.length).split('.');
    const valid = crypto.verify(
      'RSA-SHA256',
      Buffer.from(`${header}.${claims}`),
      publicKey,
      Buffer.from(signature, 'base64url')
    );
    expect(valid).toBe(true);

    const decoded = JSON.parse(Buffer.from(claims, 'base64url').toString('utf8'));
    expect(decoded).toMatchObject({
      iss: serviceAccount.client_email,
      aud: 'google',
      typ: 'savetowallet',
      origins: ['https://cards.avantiinsieme.ca'],
      payload: { genericObjects: [{ id: '3388000000012345678.card123' }] },
    });
  });

  it('creates the shared class only when it does not exist', async () => {
    wallet.genericclass.get.mockRejectedValue(notFound);
    await createGoogleWalletPass(card);
    expect(wallet.genericclass.insert).toHaveBeenCalledWith({
      requestBody: expect.objectContaining({ id: '3388000000012345678.avanti_business_card' }),
    });

    jest.clearAllMocks();
    wallet.genericclass.get.mockResolvedValue({});
    await createGoogleWalletPass(card);
    expect(wallet.genericclass.insert).not.toHaveBeenCalled();
  });

  it('patches the object when it already exists', async () => {
    wallet.genericobject.insert.mockRejectedValue(conflict);
    wallet.genericobject.patch.mockResolvedValue({});
    const result = await createGoogleWalletPass(card);
    expect(result.success).toBe(true);
    expect(wallet.genericobject.patch).toHaveBeenCalledWith({
      resourceId: '3388000000012345678.card123',
      requestBody: expect.objectContaining({ header: { defaultValue: { language: 'en-US', value: 'Jane Doe' } } }),
    });
  });

  it('fails cleanly when the issuer ID is missing', async () => {
    delete process.env.GOOGLE_WALLET_ISSUER_ID;
    jest.spyOn(console, 'error').mockImplementation(() => {});
    const result = await createGoogleWalletPass(card);
    expect(result).toEqual({ success: false, error: 'GOOGLE_WALLET_ISSUER_ID is not configured' });
    expect(wallet.genericobject.insert).not.toHaveBeenCalled();
  });
});

describe('signSaveToken', () => {
  it('signs deterministically for a fixed time', () => {
    const a = signSaveToken(serviceAccount, 'x.y', 1700000000);
    const b = signSaveToken(serviceAccount, 'x.y', 1700000000);
    expect(a).toBe(b);
  });
});
