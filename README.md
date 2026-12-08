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
