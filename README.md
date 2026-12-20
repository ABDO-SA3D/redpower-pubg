# Red Power — شحن شدات ببجي موبايل مصر

متجر مصري لشحن شدات ببجي موبايل (UC) والرويال باس واشتراكات Prime وPrime Plus وWOW عبر InstaPay والمحافظ الإلكترونية المصرية، مع تحقق حي من رقم الـ ID ولوحة تحكم إدارة مربوطة بـ Firebase Firestore.

## المتطلبات

- **Node.js** (يفضل v22.12+ لتشغيل `node server.ts`؛ بعض حزم Firebase 13 تعلن `>=24.12.0`).
- **إنترنت** لـ Firebase Auth/Firestore وخطوط Google Fonts.
- **Google Chrome / Chromium** (اختياري محلياً للتحقق الحي من Midasbuy) أو API وسيط عبر `MIDASBUY_LOOKUP_URL`.

## التشغيل المحلي

1. تثبيت المكتبات:
   ```bash
   npm install
   ```
2. انسخ `.env.example` إلى `.env` (ملاحظة: `server.ts` يقرأ `.env` فقط وليس `.env.local`):
   - على Windows، حدد مسار Chrome في `MIDASBUY_CHROME_PATH`:
     ```env
     MIDASBUY_CHROME_PATH="C:\Program Files\Google\Chrome\Application\chrome.exe"
     ```
   - أو في بيئة الإنتاج استخدم `MIDASBUY_LOOKUP_URL` و`MIDASBUY_API_KEY`.
   - المشروع لا يستخدم `GEMINI_API_KEY`.
3. تشغيل السيرفر المحلي:
   ```bash
   npm run dev
   ```
   سيعمل الموقع على `http://localhost:3000`.

## الأوامر المتاحة

- `npm run dev` — تشغيل خادم Express + Vite للتطوير
- `npm run build` — بناء واجهة الإنتاج في `dist/`
- `npm start` — تشغيل السيرفر (`NODE_ENV=production` يخدم `dist/`)
- `npm run lint` — فحص TypeScript (`tsc --noEmit`)
- `npm run rules:lint` — فحص قواعد الأمان (`eslint firestore.rules`)
- `npm test` — تشغيل الاختبارات (`server/midasbuyLookup.test.ts` و`src/utils/storeData.test.ts`)
- `npm run clean` — حذف `dist/` و`server.js`

## إعداد Firebase الخاص بك

1. أنشئ مشروع Firebase وفعّل **Google** و**Email/Password** من **Authentication → Sign-in method**. أضف `abdo-sa3d.github.io` وأي دومين مخصص إلى **Authorized domains**. حسابات البريد تحتاج تأكيد البريد قبل مزامنة PUBG ID والطلبات.
2. أنشئ قاعدة **Firestore** وطبّق قواعد [firestore.rules](firestore.rules).
3. استبدل القيم في `firebase-applet-config.json` بإعدادات مشروعك.
4. غيّر `BOOTSTRAPPED_ADMIN_EMAIL` في `src/lib/firebase.ts` والإيميل المماثل في `firestore.rules` (أو أضف الـ UID في collection `/admins/{uid}`).
5. من لوحة الإدارة اضبط رقم الواتساب وحسابات InstaPay والمحافظ الإلكترونية وفعّل الكوبونات.

## GitHub Pages والدومين المخصص

يستخدم بناء GitHub Pages مسار المشروع `/redpower-pubg/`. عند ربط دومين مخصص على جذر الموقع، ابنِ الواجهة باستخدام `GITHUB_PAGES_BASE_PATH=/` حتى تعمل الصور والملفات على الدومين الجديد.
