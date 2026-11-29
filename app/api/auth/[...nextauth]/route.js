// app/api/auth/[...nextauth]/route.js
// NextAuth route handler. Configuration lives in /auth.js.

import { handlers } from '@/auth';

export const runtime = 'nodejs';
export const { GET, POST } = handlers;
