import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';
import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextFetchEvent, type NextRequest } from 'next/server';

/**
 * jewelryai.app runs two account systems while /suite is migrated:
 *
 *   /suite, /api/suite   — Clerk (existing, paid, untouched)
 *   /app, /onboarding    — Supabase Auth, the unified JewelryAI account
 *
 * Next allows one proxy, so this dispatches to whichever owns the path. The
 * matchers are disjoint, so neither can ever see the other's requests.
 */

const isSuiteRoute = createRouteMatcher(['/suite(.*)', '/api/suite(.*)']);

const isPublicSuiteRoute = createRouteMatcher([
  '/suite/sign-in(.*)',
  '/suite/sign-up(.*)',
  '/api/suite/dodo/webhook',
]);

const clerkHandler = clerkMiddleware(async (auth, req) => {
  if (!isPublicSuiteRoute(req)) {
    await auth.protect();
  }
});

/**
 * Refreshes the Supabase session cookie and gates the dashboard. Session
 * refresh has to happen here rather than in a layout: Server Components cannot
 * write cookies, so without this a long-lived tab would silently sign out.
 */
async function supabaseProxy(request: NextRequest): Promise<NextResponse> {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value);
          }
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
        },
      },
    }
  );

  // getUser() revalidates the token with Supabase; getSession() would trust
  // whatever the cookie claims.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const url = request.nextUrl.clone();
    url.pathname = '/login';
    url.search = `?next=${encodeURIComponent(request.nextUrl.pathname)}`;
    return NextResponse.redirect(url);
  }

  return response;
}

export default async function proxy(request: NextRequest, event: NextFetchEvent) {
  if (isSuiteRoute(request)) {
    return clerkHandler(request, event);
  }

  return supabaseProxy(request);
}

export const config = {
  matcher: [
    '/suite/:path*',
    '/api/suite/:path*',
    '/app',
    '/app/:path*',
    '/onboarding',
    '/api/leads/:path*',
    '/api/upload/:path*',
  ],
};
