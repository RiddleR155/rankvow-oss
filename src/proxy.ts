import type { NextRequest } from "next/server";

import { updateSession } from "@/lib/supabase/middleware";

export default async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: [
    /*
     * Everything except static assets, image optimisation output, and the
     * PWA files that must stay reachable without a session.
     *
     * /media matters especially: the login page's hero video is fetched by a
     * logged-out visitor, so it has to bypass the auth redirect — otherwise
     * the browser receives an HTML redirect where it expected a video and
     * silently falls back to the poster.
     */
    "/((?!_next/static|_next/image|favicon.ico|icons/|media/|manifest.webmanifest|sw.js|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico|mp4|webm|woff2?)$).*)",
  ],
};
