import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleAuth } from 'google-auth-library';

export const IOS_PREMIUM_PRODUCT_ID = 'repbreakliftime';
export const ANDROID_PREMIUM_PRODUCT_ID =
  'com.milleniumgroup.repbreak.premium.lifetime';

export function premiumProductId(platform: 'ios' | 'android'): string {
  return platform === 'ios'
    ? IOS_PREMIUM_PRODUCT_ID
    : ANDROID_PREMIUM_PRODUCT_ID;
}

export function isPremiumProductId(
  platform: 'ios' | 'android',
  productId: string,
): boolean {
  return productId === premiumProductId(platform);
}

const APPLE_PRODUCTION_URL = 'https://buy.itunes.apple.com/verifyReceipt';
const APPLE_SANDBOX_URL = 'https://sandbox.itunes.apple.com/verifyReceipt';

interface AppleInAppPurchase {
  product_id?: string;
  transaction_id?: string;
  purchase_date_ms?: string;
  cancellation_date_ms?: string;
}

interface AppleReceiptResponse {
  status?: number;
  receipt?: {
    bundle_id?: string;
    in_app?: AppleInAppPurchase[];
  };
  latest_receipt_info?: AppleInAppPurchase[];
}

export interface GoogleProductPurchase {
  purchaseState?: number;
  consumptionState?: number;
  acknowledgementState?: number;
  orderId?: string;
  purchaseTimeMillis?: string;
  cancelReason?: number;
}

export type VerifiedStorePurchase = {
  transactionId: string;
  purchasedAt: Date;
};

export function findApplePurchase(
  response: AppleReceiptResponse,
  expectedBundleId: string,
  expectedTransactionId?: string | null,
): { transactionId: string; purchasedAtMs: number } {
  if (response.status !== 0) {
    throw new BadRequestException('Apple receipt is not valid.');
  }
  if (response.receipt?.bundle_id !== expectedBundleId) {
    throw new BadRequestException('Apple receipt bundle does not match.');
  }

  const purchases = [
    ...(response.receipt?.in_app ?? []),
    ...(response.latest_receipt_info ?? []),
  ];
  const purchase = purchases.find(
    (item) =>
      item.product_id === IOS_PREMIUM_PRODUCT_ID &&
      !item.cancellation_date_ms &&
      (!expectedTransactionId || item.transaction_id === expectedTransactionId),
  );
  if (!purchase?.transaction_id) {
    throw new BadRequestException(
      'RepBreak Premium is not present in the Apple receipt.',
    );
  }
  const purchasedAtMs = Number(purchase.purchase_date_ms);
  if (!Number.isFinite(purchasedAtMs) || purchasedAtMs <= 0) {
    throw new BadRequestException('Apple receipt purchase date is not valid.');
  }

  return {
    transactionId: purchase.transaction_id,
    purchasedAtMs,
  };
}

export function googlePurchaseIsActive(
  purchase: GoogleProductPurchase,
): boolean {
  return purchase.purchaseState === 0 && purchase.cancelReason === undefined;
}

@Injectable()
export class ReceiptVerifier {
  constructor(private readonly config: ConfigService) {}

  async verifyApple(
    receipt: string,
    transactionId?: string | null,
  ): Promise<VerifiedStorePurchase> {
    if (!receipt) {
      throw new BadRequestException('Apple receipt is required.');
    }
    const bundleId = this.config.get<string>('purchases.appleBundleId');
    if (!bundleId) {
      throw new Error('APPLE_BUNDLE_ID is not configured.');
    }

    let response = await this.postAppleReceipt(APPLE_PRODUCTION_URL, receipt);
    if (response.status === 21007) {
      response = await this.postAppleReceipt(APPLE_SANDBOX_URL, receipt);
    }
    const verified = findApplePurchase(response, bundleId, transactionId);
    return {
      transactionId: verified.transactionId,
      purchasedAt: new Date(verified.purchasedAtMs),
    };
  }

  async verifyGoogle(purchaseToken: string): Promise<VerifiedStorePurchase> {
    if (!purchaseToken) {
      throw new BadRequestException('Google Play purchase token is required.');
    }
    const packageName = this.config.get<string>('purchases.googlePackageName');
    const credentialsJson = this.config.get<string>(
      'purchases.googleServiceAccountJson',
    );
    if (!packageName || !credentialsJson) {
      throw new Error('Google Play purchase verification is not configured.');
    }

    let credentials: object;
    try {
      credentials = JSON.parse(credentialsJson) as object;
    } catch {
      throw new Error('GOOGLE_PLAY_SERVICE_ACCOUNT_JSON is invalid JSON.');
    }

    const auth = new GoogleAuth({
      credentials,
      scopes: ['https://www.googleapis.com/auth/androidpublisher'],
    });
    const client = await auth.getClient();
    const accessToken = await client.getAccessToken();
    if (!accessToken.token) {
      throw new Error('Unable to authenticate with Google Play.');
    }

    const url =
      `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/` +
      `${encodeURIComponent(packageName)}/purchases/products/` +
      `${encodeURIComponent(ANDROID_PREMIUM_PRODUCT_ID)}/tokens/` +
      encodeURIComponent(purchaseToken);
    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken.token}` },
    });
    if (!response.ok) {
      throw new BadRequestException('Google Play purchase is not valid.');
    }
    const purchase = (await response.json()) as GoogleProductPurchase;
    if (!googlePurchaseIsActive(purchase)) {
      throw new BadRequestException('Google Play purchase is not active.');
    }
    const purchasedAtMs = Number(purchase.purchaseTimeMillis);
    if (!Number.isFinite(purchasedAtMs) || purchasedAtMs <= 0) {
      throw new BadRequestException('Google Play purchase date is not valid.');
    }

    return {
      transactionId: purchase.orderId ?? `google:${purchaseToken}`,
      purchasedAt: new Date(purchasedAtMs),
    };
  }

  private async postAppleReceipt(
    url: string,
    receipt: string,
  ): Promise<AppleReceiptResponse> {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        'receipt-data': receipt,
        'exclude-old-transactions': true,
      }),
    });
    if (!response.ok) {
      throw new BadRequestException('Apple receipt verification failed.');
    }
    return (await response.json()) as AppleReceiptResponse;
  }
}
