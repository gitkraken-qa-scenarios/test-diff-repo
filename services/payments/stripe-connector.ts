import Stripe from 'stripe';

export interface ChargeRequest {
  amountCents: number;
  currency: string;
  customerId: string;
  paymentMethodId: string;
  description?: string;
  metadata?: Record<string, string>;
}

export interface ChargeResult {
  chargeId: string;
  status: 'succeeded' | 'pending' | 'failed';
  amountCents: number;
  currency: string;
  receiptUrl: string | null;
  createdAt: number;
}

export interface WebhookEvent {
  type: string;
  objectId: string;
  rawPayload: Record<string, unknown>;
}

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY ?? '', {
  apiVersion: '2023-10-16',
});

export async function createCharge(request: ChargeRequest): Promise<ChargeResult> {
  const { amountCents, currency, customerId, paymentMethodId, description, metadata } = request;

  if (amountCents <= 0) {
    throw new Error(`Invalid charge amount: ${amountCents}`);
  }

  const paymentIntent = await stripe.paymentIntents.create({
    amount: amountCents,
    currency: currency.toLowerCase(),
    customer: customerId,
    payment_method: paymentMethodId,
    description: description ?? 'Core Platform charge',
    metadata: metadata ?? {},
    confirm: true,
    return_url: 'https://app.core-platform.io/payment/complete',
  });

  return {
    chargeId: paymentIntent.id,
    status: mapIntentStatus(paymentIntent.status),
    amountCents: paymentIntent.amount,
    currency: paymentIntent.currency,
    receiptUrl: null,
    createdAt: paymentIntent.created,
  };
}

export async function retrieveCharge(chargeId: string): Promise<ChargeResult> {
  const paymentIntent = await stripe.paymentIntents.retrieve(chargeId);

  return {
    chargeId: paymentIntent.id,
    status: mapIntentStatus(paymentIntent.status),
    amountCents: paymentIntent.amount,
    currency: paymentIntent.currency,
    receiptUrl: null,
    createdAt: paymentIntent.created,
  };
}

export function parseWebhookEvent(
  rawBody: string,
  signature: string,
  secret: string
): WebhookEvent {
  const event = stripe.webhooks.constructEvent(rawBody, signature, secret);

  return {
    type: event.type,
    objectId: (event.data.object as { id: string }).id,
    rawPayload: event.data.object as Record<string, unknown>,
  };
}

function mapIntentStatus(status: string): ChargeResult['status'] {
  if (status === 'succeeded') return 'succeeded';
  if (status === 'processing' || status === 'requires_action') return 'pending';
  return 'failed';
}
