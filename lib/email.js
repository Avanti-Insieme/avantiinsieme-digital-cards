import { Resend } from 'resend';
import { SITE_URL } from '@/lib/site';

const resend = new Resend(process.env.RESEND_API_KEY);

export async function sendVerificationEmail({ identifier, url }) {
  if (process.env.NODE_ENV === 'development') {
    console.log(`📧 [DEV] Verification email to ${identifier}`);
    console.log(`📧 [DEV] Verification URL: ${url}`);
    return;
  }

  try {
    const result = await resend.emails.send({
      from: process.env.EMAIL_FROM || 'noreply@avanti.cards',
      to: identifier,
      subject: 'Sign in to Avanti Cards',
      html: `
        <h2>Verify your email</h2>
        <p>Click the link below to sign in to Avanti Cards:</p>
        <a href="${url}" style="background-color: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">
          Sign in to Avanti Cards
        </a>
        <p>Or copy this link: ${url}</p>
        <p>This link expires in 24 hours.</p>
      `,
    });

    if (result.error) {
      console.error('Resend error:', result.error);
      throw result.error;
    }

    console.log('✅ Verification email sent to', identifier);
    return result;
  } catch (error) {
    console.error('Failed to send verification email:', error);
    throw error;
  }
}

export async function sendPaymentReceiptEmail({ email, plan }) {
  if (process.env.NODE_ENV === 'development') {
    console.log(`📧 [DEV] Payment receipt for ${email} (plan: ${plan})`);
    return;
  }

  try {
    const planNames = {
      single: 'Single Card ($5.99/month)',
      unlimited: 'Unlimited Cards ($9.99/month)',
    };

    const result = await resend.emails.send({
      from: process.env.EMAIL_FROM || 'noreply@avanti.cards',
      to: email,
      subject: 'Payment Confirmed - Avanti Cards',
      html: `
        <h2>Payment Confirmed!</h2>
        <p>Thank you for subscribing to Avanti Cards.</p>
        <p><strong>Plan:</strong> ${planNames[plan] || plan}</p>
        <p>You can now create and manage your digital business cards.</p>
        <a href="${SITE_URL}/dashboard" style="background-color: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">
          Go to Dashboard
        </a>
      `,
    });

    if (result.error) {
      console.error('Resend error:', result.error);
      throw result.error;
    }

    console.log('✅ Payment receipt sent to', email);
    return result;
  } catch (error) {
    console.error('Failed to send payment receipt:', error);
    throw error;
  }
}

export async function sendPaymentFailedEmail({ email, plan }) {
  if (process.env.NODE_ENV === 'development') {
    console.log(`📧 [DEV] Payment failed for ${email} (plan: ${plan})`);
    return;
  }

  const result = await resend.emails.send({
    from: process.env.EMAIL_FROM || 'noreply@avanti.cards',
    to: email,
    subject: 'Payment failed - Avanti Cards',
    html: `
      <h2>We couldn't process your payment</h2>
      <p>Please update your payment method so your cards stay active.</p>
      <a href="${SITE_URL}/dashboard/billing" style="background-color: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">
        Update billing
      </a>
    `,
  });

  if (result.error) {
    console.error('Resend error:', result.error);
    throw result.error;
  }
  return result;
}
