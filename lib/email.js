// lib/email.js
// Transactional email functions (Resend)

/**
 * Email sending module - stubbed for MVP
 * Real implementation with nodemailer/Resend to be added later
 */

export async function sendVerificationEmail({ identifier, url }) {
  console.log(`📧 [STUB] Verification email to ${identifier}`);
  console.log(`📧 [STUB] Verification URL: ${url}`);
  
  // In production, you would send a real email here
  // For now, just log it
  return Promise.resolve();
}

export async function sendPaymentReceiptEmail({ email, plan }) {
  console.log(`📧 [STUB] Payment receipt for ${email} (plan: ${plan})`);
  
  // In production, you would send a real email here
  // For now, just log it
  return Promise.resolve();
}
// import { Resend } from "resend";

// const resend = new Resend(process.env.RESEND_API_KEY);

// export async function sendVerificationEmail({ url, email }) {
//   try {
//     const response = await resend.emails.send({
//       from: "noreply@cards.avantiinsieme.ca",
//       to: email,
//       subject: "Sign in to Avanti Cards",
//       html: `
//         <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto;">
//           <h2>Sign in to Avanti Cards</h2>
//           <p>Click the link below to sign in to your account:</p>
//           <a href="${url}" style="display: inline-block; padding: 12px 24px; background: #667eea; color: white; text-decoration: none; border-radius: 8px; font-weight: 600;">
//             Sign In
//           </a>
//           <p style="color: #999; font-size: 12px; margin-top: 24px;">
//             Or paste this link in your browser: ${url}
//           </p>
//           <p style="color: #999; font-size: 12px;">
//             This link expires in 24 hours. If you didn't request this email, you can safely ignore it.
//           </p>
//         </div>
//       `,
//     });

//     if (response.error) {
//       console.error("Resend error:", response.error);
//       throw new Error(`Failed to send email: ${response.error.message}`);
//     }

//     return response;
//   } catch (error) {
//     console.error("Email send error:", error);
//     throw error;
//   }
// }

// export async function sendWelcomeEmail(email, userName) {
//   try {
//     return await resend.emails.send({
//       from: "noreply@cards.avantiinsieme.ca",
//       to: email,
//       subject: "Welcome to Avanti Cards!",
//       html: `
//         <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto;">
//           <h2>Welcome to Avanti Cards!</h2>
//           <p>Hi ${userName || "there"},</p>
//           <p>Your account is ready. You can now create your first digital business card.</p>
//           <a href="${process.env.NEXT_PUBLIC_SITE_URL}/dashboard/cards?card=new" style="display: inline-block; padding: 12px 24px; background: #667eea; color: white; text-decoration: none; border-radius: 8px; font-weight: 600;">
//             Create Your Card
//           </a>
//           <p style="color: #999; font-size: 12px; margin-top: 24px;">
//             Questions? Email us at support@avantiinsieme.ca
//           </p>
//         </div>
//       `,
//     });
//   } catch (error) {
//     console.error("Welcome email error:", error);
//   }
// }
