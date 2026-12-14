import { createHmac, createHash, timingSafeEqual } from 'node:crypto';
import { Injectable } from '@nestjs/common';

/** Sandbox-only payment adapter (`ADR-19`, `DEC-16`): tokens only, never PAN. */
@Injectable()
export class PaymentGatewayService {
  chargeSandbox(paymentToken: string): { gatewayRef: string; tokenHash: string } {
    const tokenHash = createHash('sha256').update(paymentToken).digest('hex');
    return { gatewayRef: `sandbox_${tokenHash.slice(0, 16)}`, tokenHash };
  }

  verifyWebhookSignature(rawBody: string, signature: string | undefined): boolean {
    if (!signature) return false;
    const secret = process.env.PAYMENT_WEBHOOK_SECRET ?? 'sandbox-webhook-secret';
    const expected = createHmac('sha256', secret).update(rawBody).digest('hex');
    const left = Buffer.from(expected);
    const right = Buffer.from(signature);
    return left.length === right.length && timingSafeEqual(left, right);
  }
}
