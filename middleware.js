// middleware.js
// Protect /dashboard/* routes from unauthenticated access

import { NextResponse } from 'next/server';

export function middleware(request) {
  const { pathname } = request.nextUrl;

  // Protect dashboard routes
  if (pathname.startsWith('/dashboard')) {
    // Check for NextAuth session cookie
    const sessionToken = request.cookies.get('authjs.session-token')?.value ||
      request.cookies.get('__Secure-authjs.session-token')?.value;

    if (!sessionToken) {
      // Redirect to signin
      const url = new URL('/auth/signin', request.url);
      url.searchParams.set('callbackUrl', pathname + request.nextUrl.search);
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
}
// export async function middleware(request) {
//   const pathname = request.nextUrl.pathname;

//   // Protect dashboard routes
//   if (pathname.startsWith("/dashboard")) {
//     // const session = await NextAuth.auth();
//     const token = await getToken({
//       req: request,
//       secret: process.env.NEXTAUTH_SECRET,
//     });

//     if (!token) {
//       // Redirect to sign in with callback URL
//       const url = new URL('/auth/signin', request.url);
//       url.searchParams.set('callbackUrl', pathname);
//       return NextResponse.redirect(url);
//     }

//     // if (!session) {
//     //   // Redirect to sign in with return URL
//     //   const url = new URL("/auth/signin", request.url);
//     //   url.searchParams.set("callbackUrl", pathname);
//     //   return Response.redirect(url);
//     // }
//   }

//   // Allow the request to proceed
//   return NextResponse.next();
//   // return undefined;
// }

// Only run middleware on dashboard routes
export const config = {
  matcher: [
    "/dashboard/:path*",
    "/api/cards/:path*",
    "/api/billing/:path*",
  ],
};
