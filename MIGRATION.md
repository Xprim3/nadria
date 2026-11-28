# Supabase → Neon migration

This branch runs **Pizzeria Adria** on Neon (Postgres, Auth, Object Storage) instead of Supabase.

## 1. Neon Postgres

1. Create a Neon project (free tier).
2. Copy the **pooled** connection string into `DATABASE_URL`.
3. If an older database is missing columns, also run:

   ```sql
   alter table restaurant add column if not exists show_daily_menu boolean not null default false;
   alter table notice add column if not exists kind text not null default 'strip';
   ```

4. Run the schema in the Neon SQL Editor (or `psql`):

   ```bash
   psql "$DATABASE_URL" -f db/schema.sql
   ```

5. Migrate existing data from Supabase with your own dump/restore if needed (tables match `supabase/migrations` minus RLS and storage).

## 2. Neon Auth (admin login)

1. In the Neon Console, open **Settings → Better Auth** and enable Managed Better Auth.
2. Set **Sign-in with Email** on; under email/password settings, **disable public sign-up** so only operators can create accounts.
3. Copy **Auth URL** to `NEON_AUTH_BASE_URL` and **JWKS URL** to `NEON_AUTH_JWKS_URL` (Console → Better Auth → Project Info).
4. Generate `NEON_AUTH_COOKIE_SECRET` (32+ chars), e.g. `openssl rand -base64 32`.
5. Add the production site URL (and preview URLs if used) to Auth **trusted origins**.

### First admin user

Public sign-up is disabled. Create the first admin with the Neon CLI (recommended):

```bash
neon auth sign-up --project-id <your-project-id> \
  --email admin@example.com \
  --name "Admin" \
  --password '<strong-password>'
```

Or use the Console **Better Auth** user tools if available. Do not enable open registration on the public site.

Admin routes (`/admin/*` except `/admin/login`) require a Neon Auth session. Auth API is served at `/api/auth/*`.

## 3. Neon Object Storage

1. Create a bucket named `adria-images` with **public read**.
2. Create S3 credentials in Neon and set:

   - `AWS_ACCESS_KEY_ID`
   - `AWS_SECRET_ACCESS_KEY`
   - `AWS_ENDPOINT_URL_S3`
   - `AWS_REGION`
   - `NEON_STORAGE_BUCKET=adria-images`

3. Copy existing images from Supabase Storage into the bucket, keeping object keys where possible (menu paths, `gallery/…`, `promo/…`, etc.). Full legacy URLs in the database still resolve until you rewrite columns to keys-only.

Uploads use long cache headers so Vercel image optimization can cache responses and limit Neon egress.

## 4. Deploy (Vercel)

Set all variables from `.env.example` in the Vercel project (Production and Preview as needed). Do **not** remove the live Supabase project until cutover is verified.

Keep `NEXT_PUBLIC_SITE_URL` pointed at `https://www.adriatrier.de` (or your canonical host).

## 5. Verify

- Public homepage loads restaurant data when `DATABASE_URL` is set.
- `/admin` redirects to `/admin/login` when signed out.
- Admin can sign in, upload gallery/menu images, and changes appear on the public site (`revalidate=60`).

```bash
npm run lint
npm run build
```