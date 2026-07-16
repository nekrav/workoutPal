import { claimAction } from './claim-policy';

describe('premium purchase claim policy', () => {
  it('creates a second immutable claim when the same owner buys on another store', () => {
    expect(claimAction(null, 'user_1')).toBe('create');
  });

  it('reuses an existing claim owned by the same account', () => {
    expect(claimAction({ ownerId: 'user_1' }, 'user_1')).toBe('reuse');
  });

  it('rejects a proof already claimed by another account', () => {
    expect(claimAction({ ownerId: 'user_2' }, 'user_1')).toBe('conflict');
  });
});
