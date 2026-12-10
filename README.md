# Ninilnius & Snowman

An online idle clicker with two cats: Ninilnius the black cat and Snowman the white cat. It plays on desktop and mobile, can be added to the home screen like an app, and has an online leaderboard by country.

[ภาษาไทยด้านล่าง](#นินิลเนียส--สโนว์แมน)

## Features

- **Pick your cat**, then tap to earn and buy items that raise income per tap or per second
- **10 stages**, each with its own colour theme and a set of cosmetics for the cat to wear
- **A second cat** joins after the first stage and raises idle income by 50%
- **Golden bonus**: appears every 1 to 3 minutes; catch it for a 10-second 7× boost and a 10% chance of a free cosmetic
- **Offline earnings** for up to 8 hours
- **Online leaderboard** with country selection
- The server re-checks every sync and caps tap rates, so scores cannot be inflated by editing the client

## Tech stack

- Client: TypeScript, [Svelte 5](https://svelte.dev/), [Vite](https://vite.dev/)
- Server: [Cloudflare Workers](https://developers.cloudflare.com/workers/) and D1 (free plan)
- Tests: [Vitest](https://vitest.dev/) with the Cloudflare Workers pool

## Run locally

```sh
npm install
npx wrangler d1 migrations apply cat-clicker --local
npm run build
npx wrangler dev
```

Open http://localhost:8787. If port 8787 is busy, run `npx wrangler dev --port 8788` and open http://localhost:8788 instead.

To rebuild the client automatically while editing, use `npm run dev`.

## Tests

```sh
npm test        # 69 tests
npm run check   # svelte-check
```

## Deploy to Cloudflare

1. Log in once: `npx wrangler login`
2. Create the database: `npx wrangler d1 create cat-clicker`, then put the returned `database_id` in place of `"local"` in `wrangler.jsonc`
3. Create the tables: `npx wrangler d1 migrations apply cat-clicker --remote`
4. Deploy: `npm run deploy`

You get a link like `https://cat-clicker.<account>.workers.dev` to share. On a phone, use "Add to Home Screen" for an app icon.

---

# นินิลเนียส & สโนว์แมน

เกม clicker แมวดำกับแมวขาว เล่นได้ทั้งบนคอมและมือถือ มีตารางอันดับออนไลน์

- หน้าเกม: TypeScript + Svelte 5 + Vite
- เซิร์ฟเวอร์: Cloudflare Worker + D1 (แผนฟรี)

## รันบนเครื่อง

```sh
npm install
npx wrangler d1 migrations apply cat-clicker --local
npm run build
npx wrangler dev
```

เปิด http://localhost:8787 ถ้าพอร์ต 8787 มีโปรแกรมอื่นใช้อยู่ ให้รัน `npx wrangler dev --port 8788` แล้วเปิด http://localhost:8788 แทน

แก้หน้าเกมแล้วอยากให้ build ใหม่อัตโนมัติ ใช้ `npm run dev`

## ทดสอบ

```sh
npm test
npm run check
```

## Deploy ขึ้น Cloudflare

1. ล็อกอิน Cloudflare (ทำครั้งแรกครั้งเดียว): `npx wrangler login`
2. สร้างฐานข้อมูล: `npx wrangler d1 create cat-clicker` แล้วเอา `database_id` ที่ได้ไปใส่แทน `"local"` ใน `wrangler.jsonc`
3. สร้างตาราง: `npx wrangler d1 migrations apply cat-clicker --remote`
4. ขึ้นเว็บ: `npm run deploy`

เสร็จแล้วจะได้ลิงก์ `https://cat-clicker.<ชื่อบัญชี>.workers.dev` ส่งให้เพื่อนเล่นได้เลย บนมือถือกด "เพิ่มลงหน้าจอโฮม" จะได้ไอคอนเหมือนแอป
