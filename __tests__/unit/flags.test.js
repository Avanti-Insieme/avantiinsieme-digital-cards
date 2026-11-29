// Tests the real feature flag module.
const { isFeatureEnabled } = require('@/features/flags');

describe('isFeatureEnabled', () => {
  const saved = { ...process.env };

  afterEach(() => {
    process.env = { ...saved };
  });

  it('keeps core features on regardless of env', () => {
    process.env.FEATURE_ENABLE_BILLING = 'off';
    expect(isFeatureEnabled('auth')).toBe(true);
    expect(isFeatureEnabled('cards')).toBe(true);
  });

  it('defaults to on when unset', () => {
    delete process.env.FEATURE_ENABLE_BILLING;
    expect(isFeatureEnabled('billing')).toBe(true);
  });

  it('defaults every optional feature to on when unset', () => {
    for (const id of ['billing', 'apple-wallet', 'google-wallet', 'sharing', 'analytics', 'dev-faq']) {
      delete process.env[`FEATURE_ENABLE_${id.replace('-', '_').toUpperCase()}`];
      expect(isFeatureEnabled(id)).toBe(true);
    }
  });

  it('accepts on and off case-insensitively and ignores surrounding spaces', () => {
    process.env.FEATURE_ENABLE_SHARING = ' OFF ';
    expect(isFeatureEnabled('sharing')).toBe(false);
    process.env.FEATURE_ENABLE_SHARING = 'On';
    expect(isFeatureEnabled('sharing')).toBe(true);
  });

  it('treats an invalid value as off and logs it', () => {
    process.env.FEATURE_ENABLE_ANALYTICS = 'maybe';
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    expect(isFeatureEnabled('analytics')).toBe(false);
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });

  it('throws for an unknown feature id', () => {
    expect(() => isFeatureEnabled('nope')).toThrow('Unknown feature');
  });
});
