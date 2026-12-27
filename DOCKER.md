# Docker และ PostgreSQL

คู่มือนี้ใช้ Docker Compose สำหรับรัน backend บนเครื่อง โดยเลือก PostgreSQL
**อย่างใดอย่างหนึ่ง**: ติดตั้งบน Mac หรือรันใน Docker ขั้นตอนตัวอย่างนี้ใช้
Docker Desktop บน macOS และพอร์ต backend `3000`

## 1. สิ่งที่ต้องเตรียม

1. ติดตั้งและเปิด Docker Desktop รอจน Docker ทำงาน
2. เปิด Terminal ในโฟลเดอร์โปรเจกต์ ซึ่งมีไฟล์ `compose.yaml`
3. ตรวจสอบ Docker และ Compose:

   ```sh
   docker --version
   docker compose version
   ```

4. เลือกเตรียม PostgreSQL ตามหัวข้อ 2A หรือ 2B แล้วจึงทำหัวข้อ 3 เป็นต้นไป

## 2A. PostgreSQL ติดตั้งบน Mac

ข้ามหัวข้อนี้หากเลือกใช้ PostgreSQL ใน Docker

1. ติดตั้ง PostgreSQL และเริ่ม service หากติดตั้งไว้แล้วให้ข้ามขั้นตอนนี้
   ตัวอย่างติดตั้ง PostgreSQL 17 ด้วย [Homebrew](https://brew.sh/):

   ```sh
   brew install postgresql@17
   brew services start postgresql@17
   ```

2. ตรวจสอบว่า PostgreSQL พร้อมรับการเชื่อมต่อ:

   ```sh
   "$(brew --prefix postgresql@17)/bin/pg_isready" -h 127.0.0.1 -p 5432
   ```

   หากติดตั้งด้วยวิธีอื่น ให้ใช้ `pg_isready` จากการติดตั้งนั้น และปรับพอร์ต
   ให้ตรงกับ PostgreSQL ของเครื่อง

3. เตรียม database และผู้ใช้สำหรับแอป ตัวอย่างต่อไปนี้ใช้ชื่อผู้ใช้
   `edvisory` และ database `edvisory` โดยผู้ดูแลระบบ PostgreSQL ปัจจุบันต้องมี
   สิทธิ์สร้าง role และ database:

   ```sh
   "$(brew --prefix postgresql@17)/bin/createuser" -h 127.0.0.1 -U "$(whoami)" -P edvisory
   "$(brew --prefix postgresql@17)/bin/createdb" -h 127.0.0.1 -U "$(whoami)" -O edvisory edvisory
   ```

   คำสั่งแรกจะให้ตั้งรหัสผ่านของผู้ใช้ database หากมีผู้ใช้หรือ database อยู่แล้ว
   ให้ใช้ของเดิมหรือเลือกชื่ออื่น และปรับ `-U` หากผู้ดูแล PostgreSQL ของเครื่อง
   ไม่ใช่ชื่อผู้ใช้ macOS ปัจจุบัน

4. จดชื่อผู้ใช้ รหัสผ่าน ชื่อ database และพอร์ตไว้สำหรับหัวข้อ 3 เมื่อ backend
   อยู่ใน Docker Desktop ให้ใช้ `host.docker.internal` เป็น host แทน `localhost`

## 2B. PostgreSQL ใน Docker

ข้ามหัวข้อนี้หากเลือกใช้ PostgreSQL บน Mac ตัวอย่างนี้เผยแพร่พอร์ต database
เฉพาะบนเครื่องที่ `127.0.0.1:5433` เพื่อหลีกเลี่ยงพอร์ต `5432` ของ PostgreSQL
บนเครื่อง และเก็บข้อมูลใน Docker volume แยกต่างหาก

1. สร้างไฟล์ `.env.postgres` ในโฟลเดอร์โปรเจกต์ด้วย editor:

   ```env
   POSTGRES_USER=edvisory
   POSTGRES_PASSWORD=YOUR_TEST_PASSWORD
   POSTGRES_DB=edvisory
   ```

   เปลี่ยน `YOUR_TEST_PASSWORD` เป็นรหัสผ่านสำหรับทดสอบ อย่า commit หรือส่งไฟล์นี้
   ให้ผู้อื่น

2. สร้าง volume และเริ่ม PostgreSQL:

   ```sh
   docker volume create edvisory-db-data
   docker run -d --name edvisory-db \
     --env-file .env.postgres \
     -p 127.0.0.1:5433:5432 \
     -v edvisory-db-data:/var/lib/postgresql/data \
     postgres:17
   ```

3. รอจน database พร้อม โดยรันคำสั่งนี้ซ้ำได้:

   ```sh
   docker exec edvisory-db pg_isready -U edvisory -d edvisory
   ```

   ถ้าตั้งชื่อผู้ใช้หรือ database ต่างจากตัวอย่าง ให้เปลี่ยนค่า `-U` และ `-d`
   ตามนั้น หากไม่พร้อมให้ดู `docker logs edvisory-db`

4. สำหรับหัวข้อ 3 ใช้ host `host.docker.internal` และพอร์ต `5433` จาก backend
   container ไม่ใช่พอร์ตภายใน container ที่เป็น `5432`

> ตัวแปร `POSTGRES_USER`, `POSTGRES_PASSWORD` และ `POSTGRES_DB` ใช้เริ่มต้น
> database เมื่อ volume ว่างเท่านั้น การแก้ `.env.postgres` ภายหลังไม่เปลี่ยน
> ผู้ใช้ รหัสผ่าน หรือ database ที่มีอยู่ใน volume โดยอัตโนมัติ

## 3. ตั้งค่า backend

1. หากยังไม่มี `.env.local` ให้สร้างจากไฟล์ตัวอย่าง:

   ```sh
   cp .env.example .env.local
   ```

   หากมี `.env.local` อยู่แล้ว ให้แก้ไฟล์เดิมโดยไม่ต้องคัดลอกทับ

2. เปิด `.env.local` แล้วกำหนดค่า เช่น:

   ```env
   DATABASE_URL=postgresql://USER:PASSWORD@host.docker.internal:PORT/DATABASE_NAME
   PORT=3000
   NODE_ENV=development
   SESSION_COOKIE_NAME=session
   SESSION_TTL_DAYS=7
   ```

   - เปลี่ยน `USER`, `PASSWORD` และ `DATABASE_NAME` ให้ตรงกับ PostgreSQL ที่เลือก
   - เปลี่ยน `PORT` **ใน `DATABASE_URL`** เป็นพอร์ต database: ปกติ `5432`
     สำหรับหัวข้อ 2A หรือ `5433` สำหรับตัวอย่างในหัวข้อ 2B
   - `PORT=3000` อีกบรรทัดคือพอร์ตของ backend และต้องตรงกับ port mapping ใน
     `compose.yaml`
   - ทั้ง `postgres://` และ `postgresql://` ใช้ได้ หากชื่อผู้ใช้หรือรหัสผ่านมี
     อักขระพิเศษใน URL ต้อง percent-encode ส่วนที่เกี่ยวข้องก่อน
   - `NODE_ENV=development` ใช้สำหรับทดสอบผ่าน HTTP บนเครื่อง ส่วน production
     ควรใช้ `NODE_ENV=production` และ HTTPS

   `.env.local` มีข้อมูลลับ ห้าม commit หรือแชร์ไฟล์นี้

## 4. Build image และรัน migration

ตรวจสอบว่า PostgreSQL พร้อมแล้ว จากนั้น build image:

```sh
docker compose build
```

รัน migration เพื่อสร้างหรืออัปเดต schema ก่อนเริ่ม backend:

```sh
docker compose run --rm app node node_modules/typeorm/cli.js migration:run -d dist/data-source.js
```

หากขึ้น `No migrations are pending` หมายถึงไม่มี migration ใหม่ที่ต้องรัน
หาก database มีตารางหรือข้อมูลอยู่แล้ว ให้สำรองข้อมูลและตรวจสอบ migration ก่อน
คำสั่งนี้จะไม่รัน migration เดิมซ้ำเพียงเพราะแก้ไฟล์ migration ที่รันไปแล้ว

## 5. เริ่มและตรวจสอบ backend

หากมี container เดิมใช้พอร์ต `3000` ให้หยุด container นั้นก่อน เช่น
`docker stop edvisory-be` สำหรับ container ที่เคยสร้างด้วยชื่อนี้
จากนั้นเริ่ม backend:

```sh
docker compose up -d
docker compose logs -f app
```

กด `Ctrl+C` เพื่อออกจากการดู log โดยไม่หยุด container แล้วตรวจสอบ API:

```sh
curl http://localhost:3000/health
```

เมื่อแก้โค้ด ให้ build และสร้าง container ใหม่ด้วยคำสั่ง:

```sh
docker compose up -d --build
```

หากมี migration ใหม่ ให้รันตามหัวข้อ 4 หลัง build และก่อนเริ่มแอปใหม่ หากแก้
เฉพาะ `.env.local` ไม่ต้อง build image ใหม่ แต่ต้องสร้าง container ใหม่เพื่อ
อ่านค่า environment ใหม่:

```sh
docker compose up -d --force-recreate
```

ดูสถานะและหยุด backend:

```sh
docker compose ps
docker compose down
```

`docker compose down` ไม่หยุด PostgreSQL ที่รันแยกตามหัวข้อ 2B หากต้องการหยุด
หรือเริ่ม database นั้นอีกครั้ง:

```sh
docker stop edvisory-db
docker start edvisory-db
```

รอให้ database พร้อมก่อนเริ่ม backend ทุกครั้ง ทั้ง `edvisory-db-data` และ
`edvisory-uploads` เป็น volume แยกจาก container: การหยุดหรือลบ container
ไม่ได้ลบข้อมูลใน volume โดยอัตโนมัติ หลีกเลี่ยง `docker compose down -v`
หรือการลบ volume หากยังต้องการข้อมูล และควรสำรองฐานข้อมูลกับไฟล์อัปโหลดแยกกัน

## แก้ไขปัญหาเบื้องต้น

- **เชื่อม database ไม่ได้:** ตรวจสอบว่า PostgreSQL พร้อม ชื่อผู้ใช้ รหัสผ่าน
  ชื่อ database และพอร์ตถูกต้อง และใช้ `host.docker.internal` ไม่ใช่
  `localhost` ใน `DATABASE_URL` ของ container หากจำเป็นให้ตรวจสอบการตั้งค่า
  TCP และสิทธิ์เชื่อมต่อของ PostgreSQL โดยไม่เปิดสิทธิ์กว้างเกินจำเป็น
- **พอร์ตถูกใช้งาน:** ตรวจสอบ container หรือโปรแกรมที่ใช้พอร์ต `3000` หรือ
  `5433` ก่อนเปลี่ยน port mapping และค่าใน `.env.local` ให้ตรงกัน
- **backend เริ่มไม่สำเร็จ:** ตรวจสอบ `docker compose logs app` และผลการรัน
  migration โดยไม่เผยแพร่ log ที่มีข้อมูลลับ

## Deploy ด้วย Docker โดยไม่ใช้ Compose

Build image และกำหนด tag ตามต้องการ:

```sh
docker build -t edvisory-be:0.0.2 .
```

เตรียมไฟล์ environment สำหรับ production แยกจาก image กำหนด
`NODE_ENV=production` และ `DATABASE_URL` ไปยัง PostgreSQL ที่ container
เข้าถึงได้ จากนั้นรัน migration:

```sh
docker run --rm --env-file /path/to/production.env edvisory-be:0.0.2 \
  node node_modules/typeorm/cli.js migration:run -d dist/data-source.js
```

รัน container โดยใช้ tag เดียวกับที่ build และเก็บไฟล์อัปโหลดใน volume:

```sh
docker volume create edvisory-uploads
docker run -d --name edvisory-be \
  --env-file /path/to/production.env \
  -p 3000:3000 \
  -v edvisory-uploads:/app/uploads \
  edvisory-be:0.0.2
```

ปรับ port mapping ให้ตรงกับ `PORT` หากเปลี่ยนจาก `3000` สำหรับ production
ต้องจัดเตรียม HTTPS การสำรองข้อมูล และ persistent storage ให้เหมาะกับระบบ
