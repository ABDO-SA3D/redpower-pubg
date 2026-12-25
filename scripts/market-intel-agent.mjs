import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'public', 'data');
const OUT_FILE = path.join(OUT_DIR, 'market-intel.json');

/**
 * Baseline Midasbuy Egypt purchase reference costs & Egyptian competitor market ranges (EGP).
 * Prices can also be overridden live by the admin inside the AI Office Pricing desk.
 */
const BASELINE_TIERS = [
  {
    packageId: 'uc-60',
    labelAr: '60 UC',
    totalUc: 60,
    midasbuyEgCostEgp: 46,
    midasbuyPromoAr: 'سعر Midasbuy مصر الأساسي — بدون بونص',
    competitorMinEgp: 55,
    competitorAvgEgp: 60,
    competitorMaxEgp: 68,
  },
  {
    packageId: 'uc-325',
    labelAr: '325 UC (300+25)',
    totalUc: 325,
    midasbuyEgCostEgp: 222,
    midasbuyPromoAr: 'عرض Midasbuy مصر: 300 + 25 شدة بونص رسمي',
    competitorMinEgp: 255,
    competitorAvgEgp: 270,
    competitorMaxEgp: 290,
  },
  {
    packageId: 'uc-660',
    labelAr: '660 UC (600+60)',
    totalUc: 660,
    midasbuyEgCostEgp: 440,
    midasbuyPromoAr: 'الأكثر طلباً في Midasbuy مصر: 600 + 60 بونص',
    competitorMinEgp: 500,
    competitorAvgEgp: 530,
    competitorMaxEgp: 565,
  },
  {
    packageId: 'uc-1800',
    labelAr: '1,800 UC (1500+300)',
    totalUc: 1800,
    midasbuyEgCostEgp: 1095,
    midasbuyPromoAr: 'عرض VIP في Midasbuy مصر: 1,500 + 300 شدة مجانية',
    competitorMinEgp: 1240,
    competitorAvgEgp: 1320,
    competitorMaxEgp: 1400,
  },
  {
    packageId: 'uc-3850',
    labelAr: '3,850 UC (3000+850)',
    totalUc: 3850,
    midasbuyEgCostEgp: 2190,
    midasbuyPromoAr: 'بونص Midasbuy مصر الكبير: 3,000 + 850 شدة',
    competitorMinEgp: 2480,
    competitorAvgEgp: 2620,
    competitorMaxEgp: 2780,
  },
  {
    packageId: 'uc-8100',
    labelAr: '8,100 UC (6000+2100)',
    totalUc: 8100,
    midasbuyEgCostEgp: 4380,
    midasbuyPromoAr: 'أعلى بونص Midasbuy مصر: 6,000 + 2,100 شدة',
    competitorMinEgp: 4900,
    competitorAvgEgp: 5150,
    competitorMaxEgp: 5450,
  },
];

async function checkMidasbuyEgyptReachability() {
  const url = 'https://www.midasbuy.com/midasbuy/eg/buy/pubgm';
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    const res = await fetch(url, {
      method: 'GET',
      signal: controller.signal,
      headers: {
        'User-Agent': 'RedPowerMarketMonitor/1.0 (+https://redpowe.app/)',
        Accept: 'text/html',
      },
    });
    clearTimeout(timer);
    return {
      url,
      httpStatus: res.status,
      reachable: res.ok,
      checkedAt: new Date().toISOString(),
    };
  } catch {
    return {
      url,
      httpStatus: 0,
      reachable: false,
      checkedAt: new Date().toISOString(),
    };
  }
}

async function main() {
  const probe = await checkMidasbuyEgyptReachability();

  let existing = null;
  if (fs.existsSync(OUT_FILE)) {
    try {
      existing = JSON.parse(fs.readFileSync(OUT_FILE, 'utf8'));
    } catch {
      existing = null;
    }
  }

  const payload = {
    version: '1.0',
    region: 'EG',
    currency: 'EGP',
    referenceSource: 'Midasbuy Egypt (midasbuy.com/midasbuy/eg)',
    midasbuyProbe: probe,
    updatedAt: new Date().toISOString(),
    notesAr:
      'أسعار الشراء المرجعية من Midasbuy مصر ومتوسط أسعار المنافسين في السوق المصري — يتم تحديثها آلياً ويمكن تعديلها يدوياً من مكتب محلل الربحية.',
    tiers: Array.isArray(existing?.tiers) && existing.tiers.length > 0 ? existing.tiers : BASELINE_TIERS,
  };

  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(OUT_FILE, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
  console.log(
    `[Market Intel Agent] Updated public/data/market-intel.json (${payload.tiers.length} UC tiers, Midasbuy HTTP ${probe.httpStatus}).`,
  );
}

main();
