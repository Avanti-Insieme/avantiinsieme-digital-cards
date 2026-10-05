// lib/stripe.js
// Stripe client instance

import Stripe from 'stripe';

const stripeKey = process.env.STRIPE_SECRET_KEY;

if (!stripeKey) {
  throw new Error('STRIPE_SECRET_KEY is not defined');
}

export const stripe = new Stripe(stripeKey, {
  apiVersion: '2024-06-20',
});
