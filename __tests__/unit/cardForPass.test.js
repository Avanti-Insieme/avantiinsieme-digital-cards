// Tests the mapping from database cards to wallet pass fields.
const { cardForPass } = require('@/features/wallets/cardForPass');

describe('cardForPass', () => {
  it('maps database fields to the pass builder shape', () => {
    const result = cardForPass({
      id: 'c1',
      slug: 'jane-doe',
      userId: 'u1',
      firstName: 'Jane',
      lastName: 'Doe',
      jobTitle: 'Designer',
      company: 'Acme',
      email: 'jane@example.com',
      phone: null,
      website: 'https://jane.example',
      location: 'Halifax',
    });

    expect(result).toEqual({
      id: 'c1',
      slug: 'jane-doe',
      userId: 'u1',
      name: 'Jane Doe',
      title: 'Designer',
      company: 'Acme',
      email: 'jane@example.com',
      phone: null,
      website: 'https://jane.example',
      address: 'Halifax',
    });
  });
});
