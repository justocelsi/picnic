import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * Headers de seguridad aplicados a TODAS las rutas. Refuerzan transporte
 * (HSTS), bloquean clickjacking (X-Frame-Options/CSP frame-ancestors),
 * desactivan sniffing MIME y limitan APIs sensibles del browser.
 *
 * No incluimos Content-Security-Policy estricto porque rompería Three.js
 * + Mercado Pago + Supabase WebSocket. Si en el futuro se ajusta, conviene
 * iterar primero con `Content-Security-Policy-Report-Only`.
 */
const securityHeaders = [
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  {
    key: "X-Frame-Options",
    value: "SAMEORIGIN",
  },
  {
    key: "X-Content-Type-Options",
    value: "nosniff",
  },
  {
    key: "Referrer-Policy",
    value: "strict-origin-when-cross-origin",
  },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), interest-cohort=()",
  },
];

// El Supabase de Picnic, el único origen de fotos permitido.
const hostSupabase = (() => {
  try {
    return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").hostname;
  } catch {
    return null;
  }
})();

/** @type {import('next').NextConfig} */
const nextConfig = {
  turbopack: {
    root: __dirname,
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
  // Permitir imágenes de YouTube (thumbnails) y Supabase Storage a través
  // de next/image, que requiere whitelist explícita por seguridad.
  images: {
    // Cada copia achicada se guarda 31 días en vez de 4 horas: rehacerlas todo
    // el tiempo agotó el cupo gratis de Vercel el 18/11/2026, que comparten
    // todas las webs. Es seguro: cada foto se sube con un nombre único.
    minimumCacheTTL: 60 * 60 * 24 * 31,
    deviceSizes: [640, 1080, 1920],
    imageSizes: [96, 256, 384],
    remotePatterns: [
      // Sólo el Supabase de Picnic y sin "?…". Con "*.supabase.co" cualquiera
      // podía pasar fotos ajenas por acá y gastar el cupo de Vercel. Las
      // miniaturas de YouTube van sin optimizar: no necesitan permiso.
      ...(hostSupabase
        ? [
            {
              protocol: "https",
              hostname: hostSupabase,
              pathname: "/storage/v1/object/public/**",
              search: "",
            },
          ]
        : []),
    ],
  },
};

export default nextConfig;
