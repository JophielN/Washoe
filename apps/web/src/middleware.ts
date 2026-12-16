import { decodeJwt, jwtVerify } from "jose";
import { NextResponse, type NextRequest } from "next/server";
import { AUTH_COOKIE_NAME } from "@/lib/auth";
import { FEATURES, isWmsPath } from "@/lib/features";
import { isCustomerRole, isPosPath, isStaffRole } from "@/lib/roles";

type Session = { userId: string; role: string | null };

/**
 * Baca sesi dari cookie token (JWT dari API NestJS).
 * - Jika JWT_SECRET diisi di apps/web/.env.local (sama dengan API), tanda tangan diverifikasi.
 * - Jika tidak, isi token hanya dibaca untuk keperluan routing halaman;
 *   API tetap memverifikasi token di setiap request data.
 */
async function readSession(request: NextRequest): Promise<Session | null> {
  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  if (!token) return null;
  try {
    const secret = process.env.JWT_SECRET;
    const payload = secret
      ? (
          await jwtVerify(token, new TextEncoder().encode(secret), {
            issuer: "washoe-api",
            algorithms: ["HS256"],
          })
        ).payload
      : decodeJwt(token);
    if (!payload.sub) return null;
    if (typeof payload.exp === "number" && payload.exp * 1000 < Date.now()) {
      return null;
    }
    return {
      userId: payload.sub,
      role: typeof payload.role === "string" ? payload.role : null,
    };
  } catch {
    return null;
  }
}

function safeCustomerNext(raw: string | null): string {
  if (!raw) return "/akun";
  if (raw.startsWith("/akun/masuk") || raw.startsWith("/akun/daftar")) {
    return "/akun";
  }
  if (raw.startsWith("/login") || isPosPath(raw.split("?")[0] ?? raw)) {
    return "/akun";
  }
  // Allow home, hash anchors, lacak, akun
  if (
    raw === "/" ||
    raw.startsWith("/#") ||
    raw.startsWith("/lacak") ||
    raw.startsWith("/akun") ||
    /^\/pesan([\/?#]|$)/.test(raw)
  ) {
    return raw;
  }
  return "/akun";
}

export async function middleware(request: NextRequest) {
  const response = NextResponse.next();

  const pathname = request.nextUrl.pathname;
  // Browse marketing site freely; /lacak & /akun require login
  const isPublic =
    pathname === "/" ||
    pathname.startsWith("/login") ||
    /^\/pesan(\/|$)/.test(pathname) ||
    pathname.startsWith("/akun/masuk") ||
    pathname.startsWith("/akun/daftar") ||
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon") ||
    pathname.startsWith("/backend");

  const session = await readSession(request);
  const user = session ? { id: session.userId } : null;
  const role = session?.role ?? null;

  // WMS disabled — redirect inventori/pemasok to dashboard
  if (user && isStaffRole(role) && !FEATURES.wms && isWmsPath(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    url.search = "";
    return NextResponse.redirect(url);
  }

  // Customer must not enter POS routes
  if (user && isCustomerRole(role) && isPosPath(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/akun";
    url.search = "";
    return NextResponse.redirect(url);
  }

  // Staff on customer account area → POS dashboard
  if (
    user &&
    isStaffRole(role) &&
    (pathname === "/akun" ||
      (pathname.startsWith("/akun/") &&
        !pathname.startsWith("/akun/masuk") &&
        !pathname.startsWith("/akun/daftar")) ||
      pathname.startsWith("/lacak"))
  ) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    url.search = "";
    return NextResponse.redirect(url);
  }

  // Lacak requires customer login
  if (!user && pathname.startsWith("/lacak")) {
    const url = request.nextUrl.clone();
    url.pathname = "/akun/masuk";
    url.search = "";
    url.searchParams.set("next", "/lacak");
    return NextResponse.redirect(url);
  }

  if (!user && !isPublic) {
    const url = request.nextUrl.clone();
    if (
      pathname === "/akun" ||
      pathname.startsWith("/akun/") ||
      pathname.startsWith("/lacak")
    ) {
      url.pathname = "/akun/masuk";
      url.searchParams.set("next", pathname);
    } else {
      url.pathname = "/login";
      url.searchParams.set("next", pathname);
    }
    return NextResponse.redirect(url);
  }

  if (user && pathname.startsWith("/login")) {
    const url = request.nextUrl.clone();
    url.pathname = isCustomerRole(role) ? "/akun" : "/dashboard";
    url.search = "";
    return NextResponse.redirect(url);
  }

  // Already signed-in customer visiting masuk/daftar → honor ?next=
  if (
    user &&
    isCustomerRole(role) &&
    (pathname.startsWith("/akun/masuk") || pathname.startsWith("/akun/daftar"))
  ) {
    const url = request.nextUrl.clone();
    const dest = safeCustomerNext(request.nextUrl.searchParams.get("next"));
    if (dest.includes("#")) {
      // Hash redirects: send as pathname + hash via Absolute URL
      return NextResponse.redirect(new URL(dest, request.url));
    }
    url.pathname = dest.split("?")[0] || "/akun";
    url.search = dest.includes("?") ? `?${dest.split("?")[1]}` : "";
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
