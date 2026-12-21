This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Variables de entorno y seguridad

| Variable | Obligatoria | Para qué |
| --- | --- | --- |
| `DATABASE_URL` | Sí | Conexión a Postgres en Neon. |
| `ADMIN_PIN` | Sí | PIN del panel admin. Usá uno largo (8+ caracteres), no 4 dígitos. |
| `ADMIN_SESSION_SECRET` | Recomendada | Clave larga y aleatoria para firmar la sesión del admin (por ej. `openssl rand -hex 32`). Si falta, se usa el PIN. |

Protecciones incluidas:

- Sesión de admin firmada (HMAC), `HttpOnly`, `SameSite=Strict`, que vence a la hora.
- Límite de intentos de PIN: 5 errores por IP y 30 en total cada 15 minutos.
- CSRF: la API sólo acepta escrituras en JSON enviadas desde el mismo sitio (`src/proxy.ts`).
- Validación de todos los datos de entrada y consultas SQL siempre parametrizadas.
- Gala: tokens anónimos, sólo votan los que están en la sala, un voto por categoría,
  sólo jugadores activos, límite de ingresos por IP y de personas por sala.
- Cabeceras de seguridad (CSP, anti-clickjacking, HSTS, nosniff) en `next.config.ts`.
- El CSV exportado neutraliza fórmulas para que no se ejecuten en Excel.
