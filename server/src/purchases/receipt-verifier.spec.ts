import {
  findApplePurchase,
  googlePurchaseIsActive,
  ANDROID_PREMIUM_PRODUCT_ID,
  IOS_PREMIUM_PRODUCT_ID,
  isPremiumProductId,
  premiumProductId,
} from './receipt-verifier';

describe('store receipt verification rules', () => {
  it('uses the confirmed Apple product ID and preserves the Android SKU', () => {
    expect(IOS_PREMIUM_PRODUCT_ID).toBe('repbreakliftime');
    expect(ANDROID_PREMIUM_PRODUCT_ID).toBe(
      'com.milleniumgroup.repbreak.premium.lifetime',
    );
    expect(premiumProductId('ios')).toBe('repbreakliftime');
    expect(premiumProductId('android')).toBe(ANDROID_PREMIUM_PRODUCT_ID);
    expect(isPremiumProductId('ios', 'repbreakliftime')).toBe(true);
    expect(isPremiumProductId('ios', 'repbreaklifetime')).toBe(false);
    expect(isPremiumProductId('ios', ANDROID_PREMIUM_PRODUCT_ID)).toBe(false);
    expect(isPremiumProductId('android', ANDROID_PREMIUM_PRODUCT_ID)).toBe(
      true,
    );
  });

  it('accepts only the configured product and matching Apple bundle', () => {
    const result = findApplePurchase(
      {
        status: 0,
        receipt: {
          bundle_id: 'com.milleniumgroup.repbreak',
          in_app: [
            {
              product_id: IOS_PREMIUM_PRODUCT_ID,
              transaction_id: 'apple_tx_1',
              purchase_date_ms: '1783624329814',
            },
          ],
        },
      },
      'com.milleniumgroup.repbreak',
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
                product_id: IOS_PREMIUM_PRODUCT_ID,
                transaction_id: 'apple_tx_1',
              },
            ],
          },
        },
        'com.milleniumgroup.repbreak',
        'apple_tx_1',
      ),
    ).toThrow('bundle');
  });

  it('rejects Apple receipts containing a different product ID', () => {
    expect(() =>
      findApplePurchase(
        {
          status: 0,
          receipt: {
            bundle_id: 'com.sarken.repbreak',
            in_app: [
              {
                product_id: 'repbreaklifetime',
                transaction_id: 'apple_tx_wrong_product',
                purchase_date_ms: '1783624329814',
              },
            ],
          },
        },
        'com.sarken.repbreak',
        'apple_tx_wrong_product',
      ),
    ).toThrow('not present');
  });

  it('rejects cancelled, mismatched, and malformed Apple transactions', () => {
    const receipt = {
      status: 0,
      receipt: {
        bundle_id: 'com.milleniumgroup.repbreak',
        in_app: [
          {
            product_id: IOS_PREMIUM_PRODUCT_ID,
            transaction_id: 'cancelled',
            purchase_date_ms: '1783624329814',
            cancellation_date_ms: '1783624330000',
          },
          {
            product_id: IOS_PREMIUM_PRODUCT_ID,
            transaction_id: 'malformed',
            purchase_date_ms: 'not-a-timestamp',
          },
        ],
      },
    };

    expect(() =>
      findApplePurchase(receipt, 'com.milleniumgroup.repbreak', 'cancelled'),
    ).toThrow('not present');
    expect(() =>
      findApplePurchase(
        receipt,
        'com.milleniumgroup.repbreak',
        'another-transaction',
      ),
    ).toThrow('not present');
    expect(() =>
      findApplePurchase(receipt, 'com.milleniumgroup.repbreak', 'malformed'),
    ).toThrow('date');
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
