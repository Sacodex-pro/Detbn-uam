import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const type = requestUrl.searchParams.get("type");
  const next = requestUrl.searchParams.get("next") ?? "/tableau-de-bord";
  const safeNext = next.startsWith("/") ? next : "/tableau-de-bord";

  const redirectTo = new URL(requestUrl.toString());
  redirectTo.searchParams.delete("code");
  redirectTo.searchParams.delete("type");
  redirectTo.searchParams.delete("next");

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !key) {
    redirectTo.pathname = "/connexion";
    redirectTo.searchParams.set("error", "configuration");
    return NextResponse.redirect(redirectTo);
  }

  const cookiesToSetLater: { name: string; value: string; options: CookieOptions }[] = [];

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSetLater.push(...cookiesToSet);
      },
    },
  });

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      redirectTo.pathname = "/connexion";
      redirectTo.searchParams.set("error", "auth_callback");
      return NextResponse.redirect(redirectTo);
    }
  }

  if (type === "recovery") {
    redirectTo.pathname = "/reinitialiser-mot-de-passe";
    redirectTo.search = "";
  } else {
    redirectTo.pathname = safeNext;
    redirectTo.search = "";
  }

  const response = NextResponse.redirect(redirectTo);
  cookiesToSetLater.forEach(({ name, value, options }) => {
    response.cookies.set(name, value, options);
  });
  return response;
}
