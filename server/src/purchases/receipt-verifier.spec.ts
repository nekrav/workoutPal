import {
  findApplePurchase,
  googlePurchaseIsActive,
  PREMIUM_PRODUCT_ID,
} from './receipt-verifier';

describe('store receipt verification rules', () => {
  it('accepts only the configured product and matching Apple bundle', () => {
    const result = findApplePurchase(
      {
        status: 0,
        receipt: {
          bundle_id: 'com.milleniumgroup.workoutpal',
          in_app: [
            {
              product_id: PREMIUM_PRODUCT_ID,
              transaction_id: 'apple_tx_1',
              purchase_date_ms: '1783624329814',
            },
          ],
        },
      },
      'com.milleniumgroup.workoutpal',
      'apple_tx_1',
    );

    expect(result).toEqual({
      transactionId: 'apple_tx_1',
      purchasedAtMs: 1783624329814,
    });
  });

  it('rejects an Apple receipt for another bundle', () => {
    expect(() =>
      findApplePurchase(
        {
          status: 0,
          receipt: {
            bundle_id: 'com.attacker.app',
            in_app: [
              {
                product_id: PREMIUM_PRODUCT_ID,
                transaction_id: 'apple_tx_1',
              },
            ],
          },
        },
        'com.milleniumgroup.workoutpal',
        'apple_tx_1',
      ),
    ).toThrow('bundle');
  });

  it('requires an active, unrefunded Google one-time purchase', () => {
    expect(
      googlePurchaseIsActive({
        purchaseState: 0,
        orderId: 'GPA.1234-5678',
        purchaseTimeMillis: '1783624329814',
      }),
    ).toBe(true);
    expect(googlePurchaseIsActive({ purchaseState: 1 })).toBe(false);
    expect(googlePurchaseIsActive({ purchaseState: 0, cancelReason: 1 })).toBe(
      false,
    );
  });
});
