FROM node:22-bookworm-slim

# تثبيت متصفح Chromium الخفيف المطلوب لسكريبت Midasbuy
RUN apt-get update && apt-get install -y --no-install-recommends \
    chromium \
    ca-certificates \
    fonts-liberation \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# تثبيت المكتبات الأساسية فقط عشان الـ Build يبقى سريع وخفيف
RUN npm init -y && npm pkg set type=module && npm install express@4 tsx

COPY firebase-applet-config.json ./firebase-applet-config.json
COPY shared ./shared
COPY server/midasbuyLookup.ts ./server/midasbuyLookup.ts
COPY server/workforce ./server/workforce
COPY server/lookupServer.ts ./server/lookupServer.ts

ENV NODE_ENV=production
ENV MIDASBUY_CHROME_PATH=/usr/bin/chromium

EXPOSE 8080

CMD ["npx", "tsx", "server/lookupServer.ts"]
