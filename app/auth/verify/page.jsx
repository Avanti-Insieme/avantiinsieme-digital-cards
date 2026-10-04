import { C } from '@/lib/theme';

export default function VerifyRequest() {
  return (
    <main style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', background: C.tintBg }}>
      <div id="main" style={{ maxWidth: 400, width: '100%', padding: '40px 20px' }}>
        <div style={{ background: 'white', borderRadius: 12, padding: 40, boxShadow: `0 4px 6px rgba(0,0,0,0.1)`, textAlign: 'center' }}>
          <h1 style={{ fontSize: 28, fontWeight: 700, color: C.navy, marginBottom: 16 }}>
            Check your email
          </h1>
          <p style={{ fontSize: 16, color: C.body, marginBottom: 24, lineHeight: 1.6 }}>
            We sent a magic sign-in link to your inbox. Click it to sign in to your account.
          </p>

          <div style={{
            background: C.tintBg,
            padding: 20,
            borderRadius: 8,
            marginBottom: 24,
          }}>
            <p style={{ fontSize: 14, color: C.slate, margin: 0 }}>
              💡 Tip: The link expires in 24 hours
            </p>
          </div>

          <p style={{ fontSize: 12, color: C.slate }}>
            Didn't receive the email? Check your spam folder or try signing in again.
          </p>
        </div>
      </div>
    </main>
  );
}
