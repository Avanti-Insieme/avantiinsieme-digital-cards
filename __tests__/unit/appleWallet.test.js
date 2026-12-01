// Tests the real Apple Wallet builder with a generated certificate, key and .p12.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const forge = require('node-forge');

const PASSWORD = 'test-password';
const TEAM_ID = 'F242JWJ7DL';
const PASS_TYPE_ID = 'pass.ca.avantiinsieme.digitalcard';

const keys = forge.pki.rsa.generateKeyPair(2048);
const cert = forge.pki.createCertificate();
cert.publicKey = keys.publicKey;
cert.serialNumber = '01';
cert.validity.notBefore = new Date(Date.now() - 86400000);
cert.validity.notAfter = new Date(Date.now() + 86400000 * 365);
const attrs = [
  { name: 'commonName', value: `Pass Type ID: ${PASS_TYPE_ID}` },
  { shortName: 'OU', value: TEAM_ID },
];
cert.setSubject(attrs);
cert.setIssuer(attrs);
cert.sign(keys.privateKey, forge.md.sha256.create());

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'apple-wallet-'));
const p12Path = path.join(dir, 'test.p12');
const wwdrPath = path.join(dir, 'wwdr.cer');
fs.writeFileSync(
  p12Path,
  Buffer.from(
    forge.asn1.toDer(forge.pkcs12.toPkcs12Asn1(keys.privateKey, [cert], PASSWORD, { algorithm: '3des' })).getBytes(),
    'binary'
  )
);
fs.writeFileSync(wwdrPath, Buffer.from(forge.asn1.toDer(forge.pki.certificateToAsn1(cert)).getBytes(), 'binary'));

process.env.APPLE_WALLET_P12_PATH = p12Path;
process.env.APPLE_WALLET_WWDR_PATH = wwdrPath;
process.env.APPLE_WALLET_P12_PASSWORD = PASSWORD;
process.env.APPLE_WALLET_TEAM_ID = TEAM_ID;
process.env.APPLE_WALLET_PASS_TYPE_ID = PASS_TYPE_ID;

const { generateAppleWalletPass } = require('@/features/wallets/apple/pass');

const card = {
  id: 'card123',
  slug: 'jane-doe',
  name: 'Jane Doe',
  title: 'Designer',
  company: 'Acme',
  email: 'jane@example.com',
  phone: null,
  website: null,
  address: 'Halifax',
};

afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));

it('builds a pass with the expected top-level fields and a QR code to the card page', async () => {
  const result = await generateAppleWalletPass(card);
  expect(result.success).toBe(true);

  const passJson = JSON.parse(result.files['pass.json'].toString());
  expect(passJson).toMatchObject({
    formatVersion: 1,
    passTypeIdentifier: PASS_TYPE_ID,
    teamIdentifier: TEAM_ID,
    serialNumber: 'card123',
    description: "Jane Doe's Business Card",
  });
  expect(passJson.pass).toBeUndefined();
  expect(passJson.barcodes[0].message).toBe('https://cards.avantiinsieme.ca/cards/jane-doe');
});

it('lists every file in the manifest with the correct SHA-1 hash', async () => {
  const { files } = await generateAppleWalletPass(card);
  const manifest = JSON.parse(files['manifest.json'].toString());
  const crypto = require('node:crypto');

  for (const name of ['pass.json', 'icon.png', 'logo.png']) {
    const hash = crypto.createHash('sha1').update(files[name]).digest('hex');
    expect(manifest[name]).toBe(hash);
  }
});

it('signs the manifest with a PKCS#7 signature that openssl verifies', async () => {
  const { execFileSync } = require('node:child_process');
  const { files } = await generateAppleWalletPass(card);

  const sigPath = path.join(dir, 'signature.der');
  const manifestPath = path.join(dir, 'manifest.json');
  fs.writeFileSync(sigPath, files['signature']);
  fs.writeFileSync(manifestPath, files['manifest.json']);

  // -noverify skips the certificate chain check (the test certificate is self-signed)
  // but still verifies the signature over the manifest.
  const output = execFileSync(
    'openssl',
    ['smime', '-verify', '-noverify', '-inform', 'DER', '-in', sigPath, '-content', manifestPath, '-binary'],
    { stdio: ['ignore', 'pipe', 'pipe'] }
  ).toString();
  expect(output).toBe(files['manifest.json'].toString());
});

it('refuses to build an unsigned pass when the certificate is missing', async () => {
  jest.resetModules();
  const saved = process.env.APPLE_WALLET_P12_PATH;
  process.env.APPLE_WALLET_P12_PATH = path.join(dir, 'missing.p12');
  jest.spyOn(console, 'error').mockImplementation(() => {});

  const { generateAppleWalletPass: generate } = require('@/features/wallets/apple/pass');
  const result = await generate(card);
  expect(result.success).toBe(false);
  expect(result.error).toContain('certificate not found');

  process.env.APPLE_WALLET_P12_PATH = saved;
  console.error.mockRestore();
});
