import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { NAMA_COOKIE_DEMO } from "@/lib/auth/skema";
import { apakahSupabaseTerkonfigurasi } from "@/lib/supabase/env";

const RUTE_PUBLIK = ["/login", "/lupa-password", "/demo"];

function adalahRutePublik(pathname: string): boolean {
  return RUTE_PUBLIK.some(
    (rute) => pathname === rute || pathname.startsWith(`${rute}/`),
  );
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // PRD 7.7: Panel simulasi dev hanya aktif bila lingkungan bukan produksi
  if (pathname.startsWith("/dev") && process.env.NODE_ENV === "production") {
    return NextResponse.rewrite(new URL("/_not-found", request.url));
  }

  // Biarkan aset publik dan endpoint internal
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api") ||
    pathname === "/favicon.ico"
  ) {
    return NextResponse.next();
  }

  let sudahLogin = false;
  let response = NextResponse.next({ request });

  if (apakahSupabaseTerkonfigurasi()) {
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
      },
    );

    const {
      data: { user },
    } = await supabase.auth.getUser();
    sudahLogin = Boolean(user);
  } else if (process.env.NODE_ENV !== "production") {
    sudahLogin = Boolean(request.cookies.get(NAMA_COOKIE_DEMO)?.value);
  }

  // Halaman utama "/" diarahkan sesuai status sesi
  if (pathname === "/") {
    const tujuan = sudahLogin ? "/dashboard" : "/login";
    return NextResponse.redirect(new URL(tujuan, request.url));
  }

  // Belum login mencoba masuk halaman terproteksi
  if (!sudahLogin && !adalahRutePublik(pathname)) {
    const urlLogin = new URL("/login", request.url);
    urlLogin.searchParams.set("lanjut", pathname);
    return NextResponse.redirect(urlLogin);
  }

  // Sudah login membuka /login -> arahkan ke /dashboard
  if (sudahLogin && pathname === "/login") {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|mjs)$).*)"],
};
