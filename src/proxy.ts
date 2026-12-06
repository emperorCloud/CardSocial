import { NextRequest, NextResponse } from 'next/server';

/**
 * Page d'administration « secrète » :
 *  - elle n'existe publiquement que sous /<ADMIN_PATH> (variable d'environnement, ex. gestion-k7x2p9qa) ;
 *  - l'URL interne /panel-interne répond toujours 404 en accès direct ;
 *  - sans ADMIN_PATH valide, la page admin est introuvable (sûr par défaut) ;
 *  - jamais listée dans le sitemap/robots, et servie avec noindex.
 */
const INTERNAL = '/panel-interne';
const RESERVED = new Set(['commander', 'tarifs', 'suivi', 'conditions', 'tiktok', 'instagram', 'facebook', 'youtube', 'api', 'admin']);

function adminSlug(): string | null {
  const slug = (process.env.ADMIN_PATH ?? '').trim().replace(/^\/+|\/+$/g, '').toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]{7,63}$/.test(slug) || RESERVED.has(slug)) return null;
  return slug;
}

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname === INTERNAL || pathname.startsWith(`${INTERNAL}/`)) {
    return NextResponse.rewrite(new URL('/introuvable-404', req.url));
  }

  const slug = adminSlug();
  if (slug && (pathname === `/${slug}` || pathname === `/${slug}/`)) {
    const res = NextResponse.rewrite(new URL(INTERNAL, req.url));
    res.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive, nosnippet');
    res.headers.set('Cache-Control', 'no-store');
    return res;
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|api/|favicon.ico|icon.png|apple-icon.png|manifest.webmanifest|robots.txt|sitemap.xml|brand/|images/).*)'],
};
