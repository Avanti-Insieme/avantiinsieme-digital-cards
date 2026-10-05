// middleware.js
// Protect /dashboard/* routes from unauthenticated access

// import { auth } from "@/app/api/auth/[...nextauth]/route";
import { auth } from "@/app/api/auth/[...nextauth]/route";
import { getToken } from "next-auth/jwt"

export default auth((req) => {
  return undefined;
});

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
