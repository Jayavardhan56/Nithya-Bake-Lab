# Nithya Bake Lab — Slice of Heaven

## Credentials

### Admin
- **Email:** `admin@bakelab.com`
- **Password:** `arunamurali@2006`
- **Login URL:** `/login` (routes automatically to `/admin`)

### Baker
- No hardcoded baker credentials exist in the codebase.
- Have your baker sign up with Google on `/signup`, then open **Admin Studio → Users & Bakers** (`/admin/users`) and click **Assign Baker**. Logging in routes them automatically to `/baker`.

### Customer (User)
- **Google-only Sign-Up** on `/signup` (or Google / Email login on `/login`).

---

## 1. Push Project to GitHub

Make sure `.env.local` is **not** pushed (`.env*` is already ignored in `.gitignore`).

```bash
git init
git add .
git commit -m "Initial production build of Nithya Bake Lab PWA"
git branch -M main
git remote add origin https://github.com/<your-username>/nithya-bake-lab.git
git push -u origin main
```

---

## 2. Deploy to Vercel

1. Go to [vercel.com](https://vercel.com) → **Add New → Project** → import your `nithya-bake-lab` GitHub repository.
2. In **Environment Variables**, add the exact values from your `.env.local`:
   - `NEXT_PUBLIC_SUPABASE_URL` = `https://bndzigkibgpnkfxbckyi.supabase.co` *(without `/rest/v1/`)*
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = `your_supabase_publishable_anon_key`
   - `NEXT_PUBLIC_ADMIN_PIN` = `2024`
3. Click **Deploy** and copy your live URL (e.g. `https://nithya-bake-lab.vercel.app`).

---

## 3. Update OAuth Redirects for Live Vercel URL

1. **Google Cloud Console → APIs & Services → Credentials → OAuth Client:**
   - Under **Authorized JavaScript origins**, add:
     - `https://your-vercel-app.vercel.app`
   - Keep **Authorized redirect URI** as:
     - `https://bndzigkibgpnkfxbckyi.supabase.co/auth/v1/callback`
2. **Supabase Dashboard → Authentication → URL Configuration:**
   - Set **Site URL** to `https://your-vercel-app.vercel.app`
   - Under **Redirect URLs**, keep `http://localhost:3000/auth/callback` and add:
     - `https://your-vercel-app.vercel.app/auth/callback`
