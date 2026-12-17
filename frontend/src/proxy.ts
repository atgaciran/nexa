import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

/**
 * Backend-for-Frontend (BFF) Proxy Yapılandırması
 * Next.js 16 App Router standardı: `proxy.ts` (eski adıyla `middleware.ts`)
 * 
 * Bu katman:
 * 1. Tarayıcıdan gelen `/api/*` isteklerini yakalar ve arka uç (backend) sunucusuna şeffaf bir şekilde proxy (rewrite) eder.
 * 2. Hassas token ve çerezleri (HttpOnly cookies) Authorization Bearer başlığına dönüştürerek backend'e güvenle iletir.
 * 3. CORS kısıtlamalarını aşar ve backend'in gerçek IP/port adresini istemci tarafında maskeler.
 * 4. İstemciye giden yanıtlara temel güvenlik başlıklarını (Security Headers) ekler.
 */

// Hedef Backend API Adresi (Öncelik sırasıyla: Ortam değişkeni -> Yapılandırma -> Yerel fallback)
const BACKEND_BASE_URL =
  process.env.BACKEND_API_URL ||
  process.env.NEXT_PUBLIC_BACKEND_URL ||
  'http://localhost:8000';

// CORS yapılandırması
const CORS_HEADERS = {
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, PATCH, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With',
  'Access-Control-Allow-Credentials': 'true',
};

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  // =========================================================================
  // 1. API İSTEKLERİNİN PROXY EDİLMESİ (BFF Gateway Katmanı)
  // =========================================================================
  if (pathname.startsWith('/api/')) {
    // OPTIONS (CORS Preflight) isteklerini doğrudan yanıtla
    if (request.method === 'OPTIONS') {
      const origin = request.headers.get('origin') || '*';
      return NextResponse.json(
        {},
        {
          headers: {
            ...CORS_HEADERS,
            'Access-Control-Allow-Origin': origin,
          },
        }
      );
    }

    // FastAPI collection root endpoints (@router.get("/") / @router.post("/")) expect a trailing slash.
    // Next.js strips trailing slashes before proxy.ts (308), so we restore it on the upstream rewrite
    // to prevent FastAPI from issuing a cross-origin 307 redirect that drops the Authorization header.
    const COLLECTION_ROOTS = new Set([
      '/api/v1/users',
      '/api/v1/applicants',
      '/api/v1/exams',
      '/api/v1/evaluations',
      '/api/v1/interviews',
    ]);
    const upstreamPath = COLLECTION_ROOTS.has(pathname) ? `${pathname}/` : pathname;

    // Hedef backend URL'ini oluştur
    const targetUrl = new URL(upstreamPath + search, BACKEND_BASE_URL);

    // İstek başlıklarını klonla ve zenginleştir
    const requestHeaders = new Headers(request.headers);

    // Çerezde saklanan oturum token'ı varsa Authorization başlığı olarak enjekte et
    const token =
      request.cookies.get('token')?.value ||
      request.cookies.get('auth_token')?.value ||
      request.cookies.get('session_token')?.value;

    if (token && !requestHeaders.has('authorization')) {
      requestHeaders.set('authorization', `Bearer ${token}`);
    }

    // Network & Forwarding başlıkları
    requestHeaders.set('x-forwarded-host', request.nextUrl.host);
    requestHeaders.set('x-forwarded-proto', request.nextUrl.protocol.replace(':', ''));
    requestHeaders.set('x-bff-proxy', 'nextjs-proxy');

    // NextResponse.rewrite ile URL maskelemesi yaparak isteği arka uca ilet
    const rewriteResponse = NextResponse.rewrite(targetUrl, {
      request: {
        headers: requestHeaders,
      },
    });

    // CORS başlıklarını ekle
    const origin = request.headers.get('origin') || '*';
    rewriteResponse.headers.set('Access-Control-Allow-Origin', origin);
    Object.entries(CORS_HEADERS).forEach(([key, value]) => {
      rewriteResponse.headers.set(key, value);
    });

    return rewriteResponse;
  }

  // =========================================================================
  // 2. SAYFA VE ROTA KORUMASI (BFF Role-Based Flow)
  // =========================================================================
  const roleCookie = request.cookies.get('user_role')?.value;
  const tokenCookie = request.cookies.get('token')?.value || request.cookies.get('auth_token')?.value;

  const isAdminRoute =
    pathname.startsWith('/admin-dashboard') ||
    pathname.startsWith('/candidate') ||
    pathname.startsWith('/users') ||
    pathname.startsWith('/exams') ||
    pathname.startsWith('/meetings') ||
    pathname.startsWith('/evaluation');

  const isSupervisorRoute =
    pathname.startsWith('/supervisor-dashboard') ||
    pathname.startsWith('/tech-candidate') ||
    pathname.startsWith('/tech-evaluation') ||
    pathname.startsWith('/tech-exams') ||
    pathname.startsWith('/tech-meetings');

  const isCandidateRoute =
    pathname.startsWith('/my-status') ||
    pathname.startsWith('/my-exams') ||
    pathname.startsWith('/my-meetings') ||
    pathname.startsWith('/kvkk');

  const isProtectedRoute =
    isAdminRoute ||
    isSupervisorRoute ||
    isCandidateRoute ||
    pathname.startsWith('/profile') ||
    pathname.startsWith('/room');

  // Oturum açmadan korumalı sayfalara erişimi engelle
  if (isProtectedRoute && !tokenCookie) {
    return NextResponse.redirect(new URL('/', request.url));
  }

  // Token ve rol çerezi mevcutsa rol uyumsuzluğunu önle
  if (tokenCookie && roleCookie) {
    if (isAdminRoute && roleCookie !== 'ADMIN') {
      const redirectPath = roleCookie === 'TEKNIK_SORUMLU' ? '/supervisor-dashboard' : '/my-status';
      return NextResponse.redirect(new URL(redirectPath, request.url));
    }
    if (isSupervisorRoute && roleCookie !== 'TEKNIK_SORUMLU') {
      const redirectPath = roleCookie === 'ADMIN' ? '/admin-dashboard' : '/my-status';
      return NextResponse.redirect(new URL(redirectPath, request.url));
    }
    if (isCandidateRoute && roleCookie !== 'ADAY') {
      const redirectPath = roleCookie === 'ADMIN' ? '/admin-dashboard' : '/supervisor-dashboard';
      return NextResponse.redirect(new URL(redirectPath, request.url));
    }
  }

  // =========================================================================
  // 3. STANDART YANIT VE GÜVENLİK BAŞLIKLARI
  // =========================================================================
  const response = NextResponse.next();

  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'SAMEORIGIN');
  response.headers.set('X-XSS-Protection', '1; mode=block');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');

  return response;
}

// Next.js 16 standart isimlendirmesi: proxy
export default proxy;

// Geriye dönük uyumluluk (Next.js 14/15 araçları için middleware alias'ı)
export const middleware = proxy;

/**
 * Proxy Matcher Yapılandırması:
 * Statik dosyalar (_next/static, _next/image, favicon, svg, png vb.) filtrelenir;
 * API ve sayfa rotaları yakalanır.
 */
export const config = {
  matcher: [
    /*
     * Aşağıdakiler dışındaki tüm rotaları eşleştir:
     * - _next/static (statik derleme dosyaları)
     * - _next/image (resim optimizasyon servisi)
     * - favicon.ico, sitemap.xml, robots.txt
     * - Medya dosyaları (svg, png, jpg, jpeg, gif, webp, ico)
     */
    '/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
  ],
};

