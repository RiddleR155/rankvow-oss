import { NextResponse, type NextRequest } from "next/server";

import { createClient } from "@/lib/supabase/server";

/**
 * Where every emailed auth link lands.
 *
 * @supabase/ssr uses the PKCE flow, so a reset link arrives as a one-time
 * `code` rather than a token in the URL fragment. A fragment never reaches the
 * server, which is why this has to be a route handler: it trades the code for
 * a real session, writes the cookies, and only then sends the visitor on.
 *
 * `next` is checked for a leading slash before use — an open redirect on an
 * auth callback would let a link that looks like ours deposit somebody, freshly
 * signed in, on a page we do not control.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = searchParams.get("next");
  const destination =
    next?.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\")
      ? next
      : "/browse";

  if (!code) {
    return NextResponse.redirect(`${origin}/login?error=link_invalid`);
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    // Expired or already used — both mean "ask for a fresh one".
    return NextResponse.redirect(`${origin}/forgot-password?error=link_expired`);
  }

  return NextResponse.redirect(`${origin}${destination}`);
}
