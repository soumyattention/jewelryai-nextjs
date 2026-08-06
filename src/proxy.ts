import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';

const isPublicSuiteRoute = createRouteMatcher([
  '/suite/sign-in(.*)',
  '/suite/sign-up(.*)',
  '/api/suite/dodo/webhook',
]);

export default clerkMiddleware(async (auth, req) => {
  if (!isPublicSuiteRoute(req)) {
    await auth.protect();
  }
});

export const config = {
  matcher: ['/suite/:path*', '/api/suite/:path*'],
};
