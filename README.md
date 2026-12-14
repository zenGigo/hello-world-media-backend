# Hello World Media — Backend

Cloudflare Worker + D1 database. Free tier. API `/api/*` par hai, Admin Panel frontend ke `admin.html` me hai.

## API

Public (bina login):
- `GET /api/health`
- `GET /api/content` — services + work + blogs ek saath
- `GET /api/services`
- `GET /api/work` — Hamara Kaam (`category='work'`)
- `GET /api/blogs` — Hamare Blog ke 3 box (`category='blog'`)

Admin (pehle `POST /api/admin/login` se token lo, 12 ghante chalta hai):
- `POST /api/admin/change-password`
- `GET /api/admin/dashboard`
- `POST /api/admin/services` · `PUT /api/admin/services/:id` · `DELETE /api/admin/services/:id`
- `POST /api/admin/work` · `PUT /api/admin/work/:id` · `DELETE /api/admin/work/:id` — body me `category: "work"` ya `category: "blog"` bhejo (blog box ke liye `"blog"`)

## Language (Hindi | English | Hinglish)

Har service/work/blog ka text teeno language me save hota hai:
- `name` / `description` / `tag` = Hinglish (default)
- `name_hi` / `description_hi` / `tag_hi` = Hindi (Devanagari)
- `name_en` / `description_en` / `tag_en` = English

Seed data (`seed.sql`) teeno language me bhara hai. Admin se naya item jodte time Hindi/English khaali chhod do to website par Hinglish wala text hi dikhega — matlab admin ka likha jaisa hai waisa dikhta hai, kuch gayab nahi hota.

## Password

Password kisi file me nahi hai, aur koi ready-made password bhi nahi hai.
Aadil khud chunta hai aur secret se set hota hai:

```bash
npx wrangler secret put ADMIN_PASSWORD
```

Pehle login ke baad Admin me "Password Badlo" se badal sakte ho — naya password D1 me hash bankar save hota hai.

## Deploy steps (exact)

Pehle Cloudflare account me login hona chahiye (ye tap sirf Aadil karega).

```bash
cd backend
npm install
npx wrangler login
npx wrangler d1 create helloworldmediadb
# jo database_id mile, use wrangler.toml me PASTE_DATABASE_ID_HERE ki jagah daalo
npm run db:remote
npx wrangler secret put ADMIN_PASSWORD
npm run deploy
```

Deploy ke baad Worker ka link milega, jaise:
`https://helloworldmediabackend.<subdomain>.workers.dev`

Us link ko frontend ke `js/config.js` me daalo:

```js
window.HWM_API_BASE = "https://helloworldmediabackend.<subdomain>.workers.dev";
```

Phir frontend dobara deploy karo. Check: Worker link par `/api/health` kholo, `ok: true` aana chahiye.

## Local test

```bash
cd backend
npm install
cp .dev.vars.example .dev.vars   # isme apna test password likho
npm run db:local
npm run dev
```

`.dev.vars` ko GitHub par kabhi mat daalo (`.gitignore` me hai).

## Hamare Blog (3 blog box)

Blog box alag table me nahi hain — `work_items` me hi `category='blog'` se rehte hain, isliye Admin se naam, ek line aur link teeno language me badal sakte ho. Seed me 3 blog hain: HELLO WORLD AADIL, Pencak Silat Blog, AI Sikho by Aadil.

Purani database (jisme category column nahi hai) par pehle ye chalao, phir `seed.sql` dobara chalao:

```bash
npx wrangler d1 execute helloworldmediadb --remote --file=./migrations/0002_blog_category.sql
npx wrangler d1 execute helloworldmediadb --remote --file=./seed.sql
```

Migration purana single Hindi-blog work item hata deta hai, taaki blog do jagah na dikhe. Nayi database par sirf `schema.sql` + `seed.sql` kaafi hai.

## Logo (naam ke bagal me, click = website khulti hai)

`work_items.logo_url` me har kaam/blog ka logo rehta hai — frontend ke andar ka path (`images/logos/...`) ya `https://` logo link. `/api/content`, `/api/work`, `/api/blogs` teeno `logoUrl` dete hain. Admin Panel ke Hamara Kaam / Hamare Blog form me **Logo URL** field hai; khaali chhodo to frontend built-in logo (`frontend/images/logos/`) dikhata hai. Seed me asli logo path bhare hain: Dadra, Apex, Pankaj Jyoti ke asli logo; HELLO WORLD AADIL aur Pencak Silat Blog ke asli favicon. Aapna Dukan (`AD`) aur AI Sikho (`AI`) ke paas asli logo nahi mila, isliye wahan saaf initial-letter mark hai — asli logo mile to Admin se Logo URL badal do.

Purani database (jisme `logo_url` column nahi hai) par pehle ye chalao, phir `seed.sql` dobara chalao:

```bash
npx wrangler d1 execute helloworldmediadb --remote --file=./migrations/0003_logo.sql
npx wrangler d1 execute helloworldmediadb --remote --file=./seed.sql
```


