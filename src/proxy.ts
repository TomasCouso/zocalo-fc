import { NextResponse, type NextRequest } from 'next/server';

const MAX_BODY_BYTES = 64 * 1024; // 64 KB alcanza de sobra para cualquier pedido de la app
const UNSAFE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

function reject(status: number, error: string) {
  return NextResponse.json({ error }, { status });
}

/**
 * Protección de la API:
 * - CSRF: sólo acepta escrituras que vengan de esta misma página (Origin / Sec-Fetch-Site).
 * - Cuerpos JSON únicamente, y con tamaño máximo.
 * - Las respuestas de la API nunca se cachean.
 */
export function proxy(request: NextRequest) {
  if (UNSAFE_METHODS.has(request.method)) {
    const fetchSite = request.headers.get('sec-fetch-site');
    if (fetchSite && fetchSite !== 'same-origin' && fetchSite !== 'none') {
      return reject(403, 'Origen no permitido');
    }

    const origin = request.headers.get('origin');
    if (origin) {
      let originHost = '';
      try {
        originHost = new URL(origin).host;
      } catch {
        return reject(403, 'Origen no permitido');
      }
      const host =
        request.headers.get('x-forwarded-host') ?? request.headers.get('host');
      if (!host || originHost !== host) {
        return reject(403, 'Origen no permitido');
      }
    } else if (!fetchSite) {
      // Ni Origin ni Sec-Fetch-Site: no viene de un navegador moderno de esta página.
      return reject(403, 'Origen no permitido');
    }

    const length = Number(request.headers.get('content-length') ?? 0);
    if (length > MAX_BODY_BYTES) {
      return reject(413, 'Pedido demasiado grande');
    }

    if (request.method !== 'DELETE') {
      const type = request.headers.get('content-type') ?? '';
      if (!type.toLowerCase().startsWith('application/json')) {
        return reject(415, 'Formato no soportado');
      }
    }
  }

  const response = NextResponse.next();
  response.headers.set('Cache-Control', 'no-store');
  return response;
}

export const config = {
  matcher: '/api/:path*',
};
