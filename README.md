# HOUSE OF REVA — Luxury Couture Boutique

An editorial luxury fashion digital atelier built for **HOUSE OF REVA**, combining realistic Apple-inspired **Liquid Glass UI**, subtle **water-caustic reflections**, a **scroll-locked cinematic logo introduction**, and a **server-protected Supabase Admin Atelier**.

---

## Extracted Brand Palette (from Original `Logo.jpeg`)

| Token | HEX | Role |
|---|---|---|
| `--reva-oxblood` | `#491012` | Primary ink, buttons, typography & borders |
| `--reva-oxblood-deep` | `#3A0706` | Deep display headings & evening velvet glass |
| `--reva-rosewood` | `#7A3B3A` | Secondary captions & labels |
| `--reva-silk-base` | `#D0BEB0` | Original silk backdrop & image mat tone |
| `--reva-silk-light` | `#E4D4C7` | Liquid glass warmth & silk highlights |
| `--reva-silk-shadow` | `#B8A594` | Soft silk shadows & borders |
| `--reva-cream` | `#F4ECE4` | Primary page canvas |
| `--reva-ivory` | `#FAF5F0` | Specular glass rim & ivory highlights |

---

## Local Development

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

- **Public Storefront**: `http://localhost:3000`
- **Private Admin Login**: `http://localhost:3000/admin/login` (not linked publicly)
- **Private Admin Dashboard**: `http://localhost:3000/admin`

## Testing & Verification

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

For full database, RLS, administrator creation (`npm run admin:create`), and Vercel deployment steps, see:
- [`docs/ADMIN_SETUP.md`](docs/ADMIN_SETUP.md)
- [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md)
- [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql)
