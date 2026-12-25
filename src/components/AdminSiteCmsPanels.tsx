import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import Chip from '@mui/material/Chip';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  Copy,
  Crown,
  Eye,
  EyeOff,
  Gamepad2,
  Gift,
  MessageCircle,
  Percent,
  Plus,
  RotateCcw,
  Save,
  Search,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Upload,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { BorderBeam } from './magicui/border-beam';
import { MagicCard } from './magicui/magic-card';
import { NumberTicker } from './magicui/number-ticker';
import { ShimmerButton } from './magicui/shimmer-button';
import type { AppUser } from '../lib/auth';
import {
  createManagedAccount,
  deleteManagedAccount,
  fetchManagedAccounts,
  updateManagedAccountRole,
  type ManagedAccountRecord,
} from '../services/localApi';
import { resolveOrderCustomerPhone } from '../utils/receiptCard';
import {
  KR_DONKATSU_BUNDLE_ASSET,
  KR_MYTHIC_CHEST_ASSET,
  KR_ROYALE_PASS_ASSET,
  KR_UC_CRATE_ASSET,
  PUBG_GAME_ICON_ASSET,
  PUBG_GLOBAL_HELMET_ASSET,
  PUBG_OFFICIAL_AKM_CHARGE_ASSET,
  PUBG_OFFICIAL_ICE_JUMP_ASSET,
  PUBG_OFFICIAL_PHARAOH_ASSET,
  PUBG_OFFICIAL_SQUAD_ASSET,
  PUBG_OFFICIAL_SUBZERO_ASSET,
  UC_1800_ASSET,
  UC_300_ASSET,
  UC_3850_ASSET,
  UC_600_ASSET,
  UC_60_ASSET,
  UC_8100_ASSET,
  UC_CATALOG,
  UC_KR_CATALOG,
  buildWhatsAppUrl,
  formatEgp,
  formatUc,
  type CatalogCategory,
  type CustomPackageItem,
  type OrderStatus,
  type PackageOverride,
  type SiteContentConfig,
  type StoreOrder,
  type UcPackage,
} from '../utils/storeData';

const QUICK_BADGE_PRESETS = [
  'الأكثر مبيعاً',
  'هدية مجانية',
  'عرض محدود',
  'VIP',
  'خصم خاص',
] as const;

const PACKAGE_ICON_PRESETS: ReadonlyArray<{ label: string; src: string }> = [
  { label: '60 UC', src: UC_60_ASSET },
  { label: '300 UC', src: UC_300_ASSET },
  { label: '600 UC', src: UC_600_ASSET },
  { label: '1800 UC', src: UC_1800_ASSET },
  { label: '3850 UC', src: UC_3850_ASSET },
  { label: '8100 UC', src: UC_8100_ASSET },
  { label: 'Royale Pass', src: KR_ROYALE_PASS_ASSET },
  { label: 'UC Crate', src: KR_UC_CRATE_ASSET },
  { label: 'Mythic', src: KR_MYTHIC_CHEST_ASSET },
  { label: 'Donkatsu', src: KR_DONKATSU_BUNDLE_ASSET },
];

type PriceSectionId = 'uc' | 'royale' | 'prime_all' | 'wow' | 'kr_offers';

const GLOBAL_SECTIONS: ReadonlyArray<{
  id: PriceSectionId;
  titleAr: string;
  descAr: string;
  bg: string;
  icon: string;
}> = [
  {
    id: 'uc',
    titleAr: 'شدات UC',
    descAr: 'باقات الشدات المباشرة والهدايا الإضافية',
    bg: PUBG_OFFICIAL_SQUAD_ASSET,
    icon: UC_600_ASSET,
  },
  {
    id: 'royale',
    titleAr: 'رويال باس (RP)',
    descAr: 'باقات شحن الموسم وفتح المهام',
    bg: PUBG_OFFICIAL_PHARAOH_ASSET,
    icon: KR_ROYALE_PASS_ASSET,
  },
  {
    id: 'prime_all',
    titleAr: 'برايم وبرايم بلس',
    descAr: 'اشتراكات Prime و Prime Plus الشهرية',
    bg: PUBG_OFFICIAL_AKM_CHARGE_ASSET,
    icon: UC_1800_ASSET,
  },
  {
    id: 'wow',
    titleAr: 'عروض WOW',
    descAr: 'باقات وعروض إضافية مميزة',
    bg: PUBG_OFFICIAL_ICE_JUMP_ASSET,
    icon: UC_3850_ASSET,
  },
];

const KR_SECTIONS: ReadonlyArray<{
  id: PriceSectionId;
  titleAr: string;
  descAr: string;
  bg: string;
  icon: string;
}> = [
  {
    id: 'uc',
    titleAr: 'شدات الكورية (KR UC)',
    descAr: 'باقات ببجي الكورية المباشرة',
    bg: PUBG_OFFICIAL_SUBZERO_ASSET,
    icon: UC_600_ASSET,
  },
  {
    id: 'kr_offers',
    titleAr: 'عروض وباندل الكورية',
    descAr: 'ميداليات دونكاتسو وصناديق الكورية',
    bg: PUBG_OFFICIAL_ICE_JUMP_ASSET,
    icon: KR_DONKATSU_BUNDLE_ASSET,
  },
];

const LEFT_FADE_MASK = {
  maskImage: 'linear-gradient(to right, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.34) 55%, transparent 100%)',
  WebkitMaskImage:
    'linear-gradient(to right, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.34) 55%, transparent 100%)',
} as const;

async function imageFileToDataUrl(file: File): Promise<string | null> {
  if (!file.type.startsWith('image/')) return null;
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onerror = () => resolve(null);
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => resolve(null);
      img.onload = () => {
        const maxDim = 360;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const r = Math.min(maxDim / width, maxDim / height);
          width = Math.max(1, Math.round(width * r));
          height = Math.max(1, Math.round(height * r));
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const out = canvas.toDataURL('image/png');
        resolve(out.length <= 450000 ? out : canvas.toDataURL('image/jpeg', 0.78));
      };
      img.src = String(reader.result ?? '');
    };
    reader.readAsDataURL(file);
  });
}

function getShortStatusAr(status: OrderStatus): string {
  switch (status) {
    case 'completed':
      return 'تم الشحن';
    case 'processing':
      return 'جاري العمل';
    case 'rejected':
      return 'مرفوض';
    default:
      return 'تم الاستلام';
  }
}

function getStatusChipClass(status: OrderStatus): string {
  switch (status) {
    case 'completed':
      return 'bg-[#1F7A4D]/10 text-[#1F6B45] dark:bg-[#57B98A]/12 dark:text-[#8FD3AC]';
    case 'processing':
      return 'bg-[#B8862B]/14 text-[#8A6116] dark:bg-[#DFB962]/12 dark:text-[#E3C27C]';
    case 'rejected':
      return 'bg-[#8C0C10]/10 text-[#8C0C10] dark:bg-[#F28489]/12 dark:text-[#F2A3A6]';
    default:
      return 'bg-[#14171F]/[0.06] text-[#475061] dark:bg-white/10 dark:text-[#B4BCCB]';
  }
}

/* ============================================================================
 * 1. CENTERED PRICES, SECTIONS & BULK PRICING STUDIO
 * ============================================================================ */
export function AdminPricesPanel({
  siteContent,
  onSaveSiteContent,
}: {
  siteContent: SiteContentConfig;
  onSaveSiteContent: (next: SiteContentConfig) => void;
}) {
  const [selectedGame, setSelectedGame] = useState<'pubg-global' | 'pubg-kr' | 'other-games'>(
    'pubg-global',
  );
  const [selectedSection, setSelectedSection] = useState<PriceSectionId>('uc');
  const [draftOverrides, setDraftOverrides] = useState<Record<string, PackageOverride>>(
    () => ({ ...siteContent.packageOverrides }),
  );
  const [customPackages, setCustomPackages] = useState<CustomPackageItem[]>(
    () => [...(siteContent.customPackages ?? [])],
  );
  const [iconPickerPkgId, setIconPickerPkgId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState<boolean>(false);
  const [showBulkTool, setShowBulkTool] = useState<boolean>(false);
  const [bulkPct, setBulkPct] = useState<string>('5');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  // New Custom Package Draft Form
  const [newLabel, setNewLabel] = useState('');
  const [newUc, setNewUc] = useState('600');
  const [newBonus, setNewBonus] = useState('60');
  const [newPrice, setNewPrice] = useState('495');
  const [newOriginalPrice, setNewOriginalPrice] = useState('');
  const [newBadge, setNewBadge] = useState('عرض جديد');
  const [newIcon, setNewIcon] = useState<string>(UC_600_ASSET);

  const updateField = (pkgId: string, patch: Partial<PackageOverride>) => {
    setDraftOverrides((prev) => ({
      ...prev,
      [pkgId]: {
        ...(prev[pkgId] ?? {}),
        ...patch,
      },
    }));
    setSavedNotice(null);
  };

  const commitAll = (
    nextOverrides: Record<string, PackageOverride>,
    nextCustom: CustomPackageItem[],
    msg: string,
  ) => {
    setDraftOverrides(nextOverrides);
    setCustomPackages(nextCustom);
    onSaveSiteContent({
      ...siteContent,
      packageOverrides: nextOverrides,
      customPackages: nextCustom,
    });
    setSavedNotice(msg);
  };

  const handleSave = () => {
    commitAll(draftOverrides, customPackages, 'تم حفظ وتطبيق كل تعديلات الأسعار والباقات على المتجر فوراً.');
  };

  const handleResetPrices = () => {
    commitAll({}, [], 'تمت استعادة جميع الأسعار والباقات الافتراضية.');
  };

  const matchesSection = (pkg: UcPackage, sec: PriceSectionId): boolean => {
    if (sec === 'prime_all') return pkg.category === 'prime' || pkg.category === 'prime_plus';
    return pkg.category === sec;
  };

  const allStorePackages = useMemo(
    () => [...UC_CATALOG, ...UC_KR_CATALOG, ...customPackages],
    [customPackages],
  );

  const pricingStats = useMemo(() => {
    let visible = 0;
    let hidden = 0;
    let discounted = 0;
    for (const pkg of allStorePackages) {
      const ov = draftOverrides[pkg.id];
      if (ov?.hidden) {
        hidden += 1;
      } else {
        visible += 1;
      }
      const p = ov?.priceEgp ?? pkg.priceEgp;
      const orig = ov?.originalPriceEgp ?? pkg.originalPriceEgp ?? 0;
      if (orig > p) discounted += 1;
    }
    return { visible, hidden, discounted, custom: customPackages.length };
  }, [allStorePackages, draftOverrides, customPackages.length]);

  const sectionPackages = useMemo(() => {
    if (!selectedGame || selectedGame === 'other-games' || !selectedSection) return [];
    const base = selectedGame === 'pubg-kr' ? UC_KR_CATALOG : UC_CATALOG;
    const extras = customPackages.filter((p) => p.gameId === selectedGame);
    return [...base, ...extras].filter((p) => matchesSection(p, selectedSection));
  }, [selectedGame, selectedSection, customPackages]);

  const applyBulkPriceAdjust = (mode: 'percent' | 'fixed', value: number) => {
    const targets =
      selectedGame && selectedGame !== 'other-games' && selectedSection
        ? sectionPackages
        : selectedGame === 'pubg-global'
          ? [...UC_CATALOG, ...customPackages.filter((p) => p.gameId === 'pubg-global')]
          : selectedGame === 'pubg-kr'
            ? [...UC_KR_CATALOG, ...customPackages.filter((p) => p.gameId === 'pubg-kr')]
            : allStorePackages;

    const next = { ...draftOverrides };
    for (const pkg of targets) {
      const cur = next[pkg.id]?.priceEgp ?? pkg.priceEgp;
      const rawNext = mode === 'percent' ? cur * (1 + value / 100) : cur + value;
      const rounded = Math.max(10, Math.round(rawNext / 5) * 5);
      next[pkg.id] = { ...(next[pkg.id] ?? {}), priceEgp: rounded };
    }
    setDraftOverrides(next);
    setSavedNotice(
      `تم تعديل أسعار ${targets.length} باقة (${mode === 'percent' ? `${value > 0 ? '+' : ''}${value}%` : `${value > 0 ? '+' : ''}${value} ج.م`}) — اضغط «حفظ ونشر الأسعار» للاعتماد.`,
    );
  };

  const applyAutoCompareDiscounts = (markupPct: number) => {
    const targets =
      selectedGame && selectedGame !== 'other-games' && selectedSection
        ? sectionPackages
        : allStorePackages;
    const next = { ...draftOverrides };
    for (const pkg of targets) {
      const cur = next[pkg.id]?.priceEgp ?? pkg.priceEgp;
      const compareAt = Math.round((cur * (1 + markupPct / 100)) / 5) * 5;
      next[pkg.id] = {
        ...(next[pkg.id] ?? {}),
        originalPriceEgp: compareAt > cur ? compareAt : cur + 15,
      };
    }
    setDraftOverrides(next);
    setSavedNotice(
      `تم ضبط سعر «قبل الخصم» (+${markupPct}%) لـ ${targets.length} باقة — اضغط «حفظ ونشر الأسعار» للاعتماد.`,
    );
  };

  const handleAddCustomPackage = () => {
    if (!selectedGame || selectedGame === 'other-games' || !selectedSection) return;
    const ucNum = Math.max(0, Math.round(Number(newUc) || 0));
    const bonusNum = Math.max(0, Math.round(Number(newBonus) || 0));
    const priceNum = Math.max(10, Math.round(Number(newPrice) || 0));
    const origNum = Math.round(Number(newOriginalPrice) || 0);
    const label = newLabel.trim() || `${formatUc(ucNum + bonusNum)} UC باقة مخصصة`;
    const targetCategory: CatalogCategory =
      selectedSection === 'prime_all' ? 'prime' : selectedSection;

    const item: CustomPackageItem = {
      id: `custom-${selectedGame}-${Date.now()}`,
      gameId: selectedGame,
      category: targetCategory,
      ucAmount: ucNum,
      bonusUc: bonusNum,
      tierLabelAr: label,
      priceEgp: priceNum,
      ...(origNum > priceNum ? { originalPriceEgp: origNum } : {}),
      ...(newBadge.trim() ? { promoBadgeAr: newBadge.trim().slice(0, 40) } : {}),
      deliveryNoteAr: 'شحن مباشر خلال 10–15 دقيقة',
      imageSrc: newIcon,
      imageAlt: label,
    };

    const nextCustom = [...customPackages, item];
    commitAll(draftOverrides, nextCustom, `تمت إضافة الباقة «${label}» ونشرها في المتجر فوراً.`);
    setNewLabel('');
    setNewOriginalPrice('');
    setShowAddForm(false);
  };

  const handleDeleteCustomPkg = (pkgId: string) => {
    const nextCustom = customPackages.filter((p) => p.id !== pkgId);
    const nextOverrides = { ...draftOverrides };
    delete nextOverrides[pkgId];
    commitAll(nextOverrides, nextCustom, 'تم حذف الباقة المخصصة.');
  };

  const handleUploadCustomPkgIcon = async (
    target: 'new' | string,
    e: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const dataUrl = await imageFileToDataUrl(file);
    if (!dataUrl) return;
    if (target === 'new') {
      setNewIcon(dataUrl);
    } else {
      updateField(target, { imageSrc: dataUrl });
    }
  };

  const globalCount = UC_CATALOG.length + customPackages.filter((p) => p.gameId === 'pubg-global').length;
  const krCount = UC_KR_CATALOG.length + customPackages.filter((p) => p.gameId === 'pubg-kr').length;

  return (
    <section className="mx-auto max-w-5xl space-y-4 text-right">
      {/* COMPACT LIFTED & CENTERED TOP CONTROL STRIP (Material UI Tabs + Section Chips) */}
      <div className="rounded-[24px] border border-[#14171F]/10 bg-white/95 p-3.5 shadow-xs backdrop-blur-md sm:p-4 dark:border-white/10 dark:bg-[#141822]/92">
        {/* Row 1: Centered Game Switcher Tabs */}
        <div className="flex flex-col items-center gap-2.5">
          <Tabs
            value={selectedGame}
            onChange={(_, nextGame: 'pubg-global' | 'pubg-kr' | 'other-games') => {
              setSelectedGame(nextGame);
              setSelectedSection('uc');
              setShowAddForm(false);
            }}
            variant="scrollable"
            scrollButtons="auto"
            allowScrollButtonsMobile
            aria-label="اختيار اللعبة"
            sx={{ '& .MuiTabs-flexContainer': { justifyContent: 'center' }, minHeight: 38 }}
          >
            <Tab
              value="pubg-global"
              label={`ببجي العالمية (${globalCount})`}
              sx={{ minHeight: 38, py: 0.75 }}
            />
            <Tab
              value="pubg-kr"
              label={`ببجي الكورية (${krCount})`}
              sx={{ minHeight: 38, py: 0.75 }}
            />
            <Tab
              value="other-games"
              label="ألعاب أخرى (توسعة)"
              sx={{ minHeight: 38, py: 0.75 }}
            />
          </Tabs>

          {/* Row 2: Centered Compact Section Chips + Inline KPI Pills */}
          {selectedGame !== 'other-games' && (
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {(selectedGame === 'pubg-kr' ? KR_SECTIONS : GLOBAL_SECTIONS).map((sec) => {
                const base = selectedGame === 'pubg-kr' ? UC_KR_CATALOG : UC_CATALOG;
                const count = [...base, ...customPackages.filter((p) => p.gameId === selectedGame)].filter(
                  (p) => matchesSection(p, sec.id),
                ).length;
                const active = selectedSection === sec.id;
                return (
                  <Chip
                    key={sec.id}
                    clickable
                    size="small"
                    color={active ? 'primary' : 'default'}
                    variant={active ? 'filled' : 'outlined'}
                    label={`${sec.titleAr} (${count})`}
                    onClick={() => {
                      setSelectedSection(sec.id);
                      setShowAddForm(false);
                    }}
                    sx={{ fontSize: '0.73rem', height: 28, px: 0.5 }}
                  />
                );
              })}
            </div>
          )}

          {/* Row 3: Compact Centered Actions + Mini Stats */}
          <div className="flex w-full flex-wrap items-center justify-center gap-2 border-t border-[#14171F]/8 pt-3 dark:border-white/10">
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
              <Chip size="small" label={`ظاهرة: ${pricingStats.visible}`} sx={{ height: 24, fontSize: '0.67rem' }} />
              <Chip
                size="small"
                color="primary"
                variant="outlined"
                label={`بخصم: ${pricingStats.discounted}`}
                sx={{ height: 24, fontSize: '0.67rem' }}
              />
              {pricingStats.hidden > 0 && (
                <Chip
                  size="small"
                  color="warning"
                  variant="outlined"
                  label={`مخفية: ${pricingStats.hidden}`}
                  sx={{ height: 24, fontSize: '0.67rem' }}
                />
              )}
            </div>

            <span className="hidden h-5 w-px bg-[#14171F]/10 sm:block dark:bg-white/10" />

            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {selectedGame !== 'other-games' && (
                <button
                  type="button"
                  onClick={() => setShowAddForm((prev) => !prev)}
                  className={`tap-press inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border px-3 text-xs font-extrabold transition ${
                    showAddForm
                      ? 'border-[#990F17]/40 bg-[#990F17]/10 text-[#990F17] dark:text-[#F28489]'
                      : 'border-[#14171F]/12 bg-[#F4F6FA] text-[#0F172A] dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]'
                  }`}
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{showAddForm ? 'إغلاق الإضافة' : 'باقة جديدة'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setShowBulkTool((prev) => !prev)}
                className={`tap-press inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition-colors ${
                  showBulkTool
                    ? 'border-[#990F17]/35 bg-[#990F17]/10 text-[#990F17] dark:text-[#F28489]'
                    : 'border-[#14171F]/12 bg-[#F4F6FA] text-[#475569] dark:border-white/12 dark:bg-[#1B202D] dark:text-[#B4BCCB]'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>تعديل جماعي</span>
              </button>

              <button
                type="button"
                onClick={handleResetPrices}
                title="استعادة الافتراضي"
                className="tap-press inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-[#14171F]/12 bg-[#F4F6FA] px-3 text-xs font-bold text-[#475569] dark:border-white/12 dark:bg-[#1B202D] dark:text-[#B4BCCB]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">الافتراضي</span>
              </button>

              <ShimmerButton
                type="button"
                onClick={handleSave}
                data-testid="admin-save-prices-btn"
                className="min-h-[34px] px-4 text-xs"
              >
                <Save className="h-3.5 w-3.5" />
                <span>حفظ ونشر الأسعار</span>
              </ShimmerButton>
            </div>
          </div>
        </div>

        {/* USEFUL EXTRA SECTION: BULK EXCHANGE-RATE & DISCOUNT ADJUSTER */}
        {showBulkTool && (
          <div className="rp-admin-subcard mt-3 space-y-3 rounded-2xl border border-[#990F17]/20 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-display text-xs font-extrabold text-[#0F172A] dark:text-[#F2F4F8]">
                  أداة تعديل الأسعار الجماعي (تعديل سريع مع تغير سعر الصرف أو العروض)
                </p>
                <p className="mt-0.5 text-[11px] text-[#64748B] dark:text-[#848FA3]">
                  ينطبق على السكشن المفتوح حالياً مع تقريب تلقائي لأقرب 5 ج.م.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowBulkTool(false)}
                className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#14171F]/[0.06] text-[#6C7689] dark:bg-white/10"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1.5 rounded-xl border border-[#14171F]/12 bg-white px-2.5 py-1 dark:border-white/12 dark:bg-[#141822]">
                <Percent className="h-3.5 w-3.5 text-[#990F17]" />
                <input
                  type="number"
                  min={1}
                  max={50}
                  dir="ltr"
                  value={bulkPct}
                  onChange={(e) => setBulkPct(e.target.value)}
                  className="font-mono-num w-12 bg-transparent text-center text-xs font-extrabold text-[#0F172A] focus:outline-none dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => applyBulkPriceAdjust('percent', Math.abs(Number(bulkPct) || 5))}
                  className="tap-press rounded-lg bg-[#0F172A] px-2.5 py-1 text-[11px] font-bold text-white dark:bg-[#F2F4F8] dark:text-[#0F172A]"
                >
                  زيادة +{Math.abs(Number(bulkPct) || 5)}%
                </button>
                <button
                  type="button"
                  onClick={() => applyBulkPriceAdjust('percent', -Math.abs(Number(bulkPct) || 5))}
                  className="tap-press rounded-lg border border-[#14171F]/15 px-2.5 py-1 text-[11px] font-bold text-[#0F172A] dark:border-white/15 dark:text-[#F2F4F8]"
                >
                  تخفيض -{Math.abs(Number(bulkPct) || 5)}%
                </button>
              </div>

              <button
                type="button"
                onClick={() => applyBulkPriceAdjust('fixed', 10)}
                className="tap-press rounded-xl border border-[#14171F]/12 bg-white px-3 py-1.5 text-[11px] font-bold text-[#0F172A] dark:border-white/12 dark:bg-[#141822] dark:text-[#F2F4F8]"
              >
                +10 ج.م للكل
              </button>
              <button
                type="button"
                onClick={() => applyBulkPriceAdjust('fixed', -10)}
                className="tap-press rounded-xl border border-[#14171F]/12 bg-white px-3 py-1.5 text-[11px] font-bold text-[#0F172A] dark:border-white/12 dark:bg-[#141822] dark:text-[#F2F4F8]"
              >
                -10 ج.م للكل
              </button>
              <button
                type="button"
                onClick={() => applyAutoCompareDiscounts(10)}
                className="tap-press rounded-xl bg-[#9E741F]/15 px-3 py-1.5 text-[11px] font-bold text-[#9E741F] dark:text-[#E3BE68]"
              >
                إظهار خصم 10% (سعر قبل الخصم)
              </button>
            </div>
          </div>
        )}

        {savedNotice && (
          <p className="mt-3 rounded-xl bg-[#15803D]/12 px-4 py-2 text-center text-xs font-extrabold text-[#15803D] dark:bg-[#15803D]/20 dark:text-[#86EFAC]">
            {savedNotice}
          </p>
        )}
      </div>

      <div className="space-y-4">
        {/* OTHER GAMES VIEW */}
        {selectedGame === 'other-games' && (
          <div className="rounded-[24px] border border-[#14171F]/10 bg-white/95 p-5 shadow-xs dark:border-white/10 dark:bg-[#141822]/92">
            <div className="flex flex-col items-center gap-2 text-center">
              <span className="btn-crimson-gradient flex h-11 w-11 items-center justify-center rounded-xl text-white">
                <Gamepad2 className="h-5 w-5" />
              </span>
              <div>
                <h3 className="font-display text-sm font-black text-[#0F172A] dark:text-[#F2F4F8]">
                  توسعة الألعاب والخدمات الأخرى في المتجر
                </h3>
                <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#848FA3]">
                  مساحة جاهزة لإضافة ألعاب شحن جديدة وربط إيراداتها تلقائياً بلوحة الإحصائيات والوكلاء.
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-3">
              {[
                { name: 'Free Fire Diamonds', desc: 'جواهر فري فاير بالـ ID المباشر', tag: 'جاهز للتفعيل' },
                { name: 'Valorant Points (VP)', desc: 'نقاط فالورانت — أوروبا والشرق الأوسط', tag: 'جاهز للتفعيل' },
                { name: 'Call of Duty Mobile CP', desc: 'نقاط CP كول أوف ديوتي موبايل', tag: 'جاهز للتفعيل' },
              ].map((game) => (
                <MagicCard key={game.name}>
                  <div className="p-4 text-center">
                    <Chip size="small" color="primary" label={game.tag} sx={{ height: 22, fontSize: '0.65rem' }} />
                    <p className="font-brand-en mt-2.5 text-sm font-extrabold text-[#0F172A] dark:text-[#F2F4F8]">
                      {game.name}
                    </p>
                    <p className="mt-1 text-xs text-[#64748B] dark:text-[#848FA3]">{game.desc}</p>
                  </div>
                </MagicCard>
              ))}
            </div>
          </div>
        )}

        {/* PACKAGES STAGE (DIRECTLY VISIBLE UNDER COMPACT CENTERED HEADER) */}
        {selectedGame !== 'other-games' && (
          <div className="space-y-4">
            {/* ADD NEW PACKAGE FROM SCRATCH */}
            {showAddForm && (
              <div className="rp-admin-subcard rounded-[20px] border border-[#14171F]/10 p-5 dark:border-white/10">
                <div className="flex items-center gap-2 border-b border-[#14171F]/8 pb-3 dark:border-white/10">
                  <Sparkles className="h-4 w-4 text-[#B5141C]" />
                  <h3 className="font-display text-sm font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                    إنشاء باقة جديدة وإضافتها للمتجر فوراً
                  </h3>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <label className="block text-[11px] font-bold text-[#6C7689] dark:text-[#848FA3]">
                      اسم الباقة
                    </label>
                    <input
                      type="text"
                      value={newLabel}
                      onChange={(e) => setNewLabel(e.target.value)}
                      placeholder="مثال: باقة الرويال الذهبية"
                      className="mt-1 min-h-[38px] w-full rounded-xl border border-[#14171F]/12 bg-white px-3 text-xs font-bold text-[#14171F] dark:border-white/12 dark:bg-[#141822] dark:text-[#F2F4F8]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#6C7689] dark:text-[#848FA3]">
                      عدد الشدات الأساسي (UC)
                    </label>
                    <input
                      type="number"
                      min={0}
                      dir="ltr"
                      value={newUc}
                      onChange={(e) => setNewUc(e.target.value)}
                      className="font-mono-num mt-1 min-h-[38px] w-full rounded-xl border border-[#14171F]/12 bg-white px-3 text-center text-xs font-bold text-[#14171F] dark:border-white/12 dark:bg-[#141822] dark:text-[#F2F4F8]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#6C7689] dark:text-[#848FA3]">
                      شدات الهدية (+)
                    </label>
                    <input
                      type="number"
                      min={0}
                      dir="ltr"
                      value={newBonus}
                      onChange={(e) => setNewBonus(e.target.value)}
                      className="font-mono-num mt-1 min-h-[38px] w-full rounded-xl border border-[#14171F]/12 bg-white px-3 text-center text-xs font-bold text-[#9A6E1B] dark:border-white/12 dark:bg-[#141822] dark:text-[#DFB962]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-bold text-[#6C7689] dark:text-[#848FA3]">
                        السعر (ج.م)
                      </label>
                      <input
                        type="number"
                        min={10}
                        dir="ltr"
                        value={newPrice}
                        onChange={(e) => setNewPrice(e.target.value)}
                        className="font-mono-num mt-1 min-h-[38px] w-full rounded-xl border border-[#14171F]/12 bg-white px-2 text-center text-xs font-extrabold text-[#B5141C] dark:border-white/12 dark:bg-[#141822] dark:text-[#F28489]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#6C7689] dark:text-[#848FA3]">
                        قبل الخصم
                      </label>
                      <input
                        type="number"
                        min={0}
                        dir="ltr"
                        value={newOriginalPrice}
                        onChange={(e) => setNewOriginalPrice(e.target.value)}
                        placeholder="اختياري"
                        className="font-mono-num mt-1 min-h-[38px] w-full rounded-xl border border-[#14171F]/12 bg-white px-2 text-center text-xs font-semibold text-[#6C7689] dark:border-white/12 dark:bg-[#141822] dark:text-[#848FA3]"
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-12">
                  <div className="lg:col-span-5">
                    <label className="block text-[11px] font-bold text-[#6C7689] dark:text-[#848FA3]">
                      شارة العرض
                    </label>
                    <input
                      type="text"
                      value={newBadge}
                      onChange={(e) => setNewBadge(e.target.value)}
                      placeholder="الأكثر مبيعاً / عرض محدود..."
                      className="mt-1 min-h-[38px] w-full rounded-xl border border-[#14171F]/12 bg-white px-3 text-xs font-bold text-[#14171F] dark:border-white/12 dark:bg-[#141822] dark:text-[#F2F4F8]"
                    />
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {QUICK_BADGE_PRESETS.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setNewBadge(preset)}
                          className="rounded-md border border-[#14171F]/10 bg-white px-2 py-0.5 text-[10.5px] font-semibold text-[#475061] hover:border-[#8C0C10] dark:border-white/10 dark:bg-[#141822] dark:text-[#B4BCCB]"
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="lg:col-span-7">
                    <div className="flex items-center justify-between">
                      <label className="block text-[11px] font-bold text-[#6C7689] dark:text-[#848FA3]">
                        اختر أيقونة الباقة (أو ارفع صورة)
                      </label>
                      <label className="tap-press inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#14171F] px-2.5 py-1 text-[10.5px] font-bold text-white dark:bg-[#F2F4F8] dark:text-[#14171F]">
                        <Upload className="h-3 w-3" />
                        <span>رفع أيقونة</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => void handleUploadCustomPkgIcon('new', e)}
                          className="sr-only"
                        />
                      </label>
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      {PACKAGE_ICON_PRESETS.map((ic) => (
                        <button
                          key={ic.label}
                          type="button"
                          onClick={() => setNewIcon(ic.src)}
                          title={ic.label}
                          className={`flex h-11 w-11 items-center justify-center rounded-xl border p-1 transition-all ${
                            newIcon === ic.src
                              ? 'border-[#8C0C10] bg-[#8C0C10]/10 ring-2 ring-[#8C0C10]/30'
                              : 'border-[#14171F]/10 bg-white dark:border-white/10 dark:bg-[#141822]'
                          }`}
                        >
                          <img src={ic.src} alt={ic.label} className="max-h-full max-w-full object-contain" />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex justify-end">
                  <button
                    type="button"
                    onClick={handleAddCustomPackage}
                    className="tap-press btn-crimson-gradient inline-flex min-h-[40px] items-center gap-2 rounded-xl px-5 text-xs font-bold text-white"
                  >
                    <Plus className="h-4 w-4" />
                    <span>إضافة الباقة للمتجر الآن</span>
                  </button>
                </div>
              </div>
            )}

            {/* PACKAGES GRID INSIDE THIS SECTION */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {sectionPackages.map((pkg) => {
                const ov = draftOverrides[pkg.id] ?? {};
                const priceVal = ov.priceEgp ?? pkg.priceEgp;
                const origVal = ov.originalPriceEgp ?? pkg.originalPriceEgp ?? 0;
                const bonusVal = ov.bonusUc ?? pkg.bonusUc;
                const labelVal = ov.tierLabelAr ?? pkg.tierLabelAr;
                const badgeVal = ov.promoBadgeAr !== undefined ? ov.promoBadgeAr : (pkg.promoBadgeAr ?? '');
                const imgVal = ov.imageSrc ?? pkg.imageSrc;
                const hidden = Boolean(ov.hidden);
                const totalPkgUc = pkg.ucAmount + bonusVal;
                const isCustom = pkg.id.startsWith('custom-');
                const discountPct =
                  origVal > priceVal ? Math.round(((origVal - priceVal) / origVal) * 100) : 0;

                return (
                  <article
                    key={pkg.id}
                    className={`rp-admin-subcard rounded-[20px] border border-[#14171F]/8 p-4 transition-opacity dark:border-white/10 ${
                      hidden ? 'opacity-55' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 border-b border-[#14171F]/8 pb-3 dark:border-white/10">
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() =>
                            setIconPickerPkgId((prev) => (prev === pkg.id ? null : pkg.id))
                          }
                          title="اضغط لتغيير الأيقونة"
                          className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#14171F]/10 bg-white p-1.5 transition-transform hover:scale-105 dark:border-white/10 dark:bg-[#141822]"
                        >
                          <img src={imgVal} alt={pkg.imageAlt} className="h-full w-full object-contain" />
                        </button>
                        <div>
                          <p dir="ltr" className="font-mono-num text-right text-xs font-extrabold text-[#9A6E1B] dark:text-[#DFB962]">
                            {formatUc(totalPkgUc)} UC
                          </p>
                          <p className="text-[10.5px] font-semibold text-[#6C7689] dark:text-[#848FA3]">
                            {discountPct > 0 ? `خصم ${discountPct}%` : bonusVal > 0 ? `هدية +${formatUc(bonusVal)}` : 'باقة أساسية'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateField(pkg.id, { hidden: !hidden })}
                          className={`tap-press inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                            hidden
                              ? 'bg-[#8C0C10] text-white'
                              : 'bg-[#14171F] text-white dark:bg-[#F2F4F8] dark:text-[#14171F]'
                          }`}
                        >
                          {hidden ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                          <span>{hidden ? 'مخفية' : 'ظاهرة'}</span>
                        </button>
                        {isCustom && (
                          <button
                            type="button"
                            onClick={() => handleDeleteCustomPkg(pkg.id)}
                            aria-label="حذف الباقة"
                            className="tap-press flex h-7 w-7 items-center justify-center rounded-lg bg-[#8C0C10]/10 text-[#8C0C10] dark:text-[#F28489]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {iconPickerPkgId === pkg.id && (
                      <div className="mt-2.5 rounded-xl border border-[#14171F]/10 bg-white p-2.5 dark:border-white/10 dark:bg-[#141822]">
                        <div className="mb-1.5 flex items-center justify-between text-[10.5px] font-bold text-[#6C7689]">
                          <span>اختر أيقونة جديدة</span>
                          <label className="cursor-pointer text-[#B5141C] hover:underline">
                            رفع صورة
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => void handleUploadCustomPkgIcon(pkg.id, e)}
                              className="sr-only"
                            />
                          </label>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {PACKAGE_ICON_PRESETS.map((ic) => (
                            <button
                              key={ic.label}
                              type="button"
                              onClick={() => {
                                updateField(pkg.id, { imageSrc: ic.src });
                                setIconPickerPkgId(null);
                              }}
                              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#14171F]/10 bg-[#F7F8FA] p-1 dark:border-white/10 dark:bg-[#1B202D]"
                            >
                              <img src={ic.src} alt={ic.label} className="max-h-full max-w-full object-contain" />
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="mt-3 space-y-2.5">
                      <div>
                        <label className="block text-[10.5px] font-semibold text-[#6C7689] dark:text-[#848FA3]">
                          اسم الباقة
                        </label>
                        <input
                          type="text"
                          value={labelVal}
                          onChange={(e) => updateField(pkg.id, { tierLabelAr: e.target.value })}
                          className="mt-1 min-h-[36px] w-full rounded-xl border border-[#14171F]/12 bg-white px-3 text-xs font-bold text-[#14171F] focus-visible:border-[#8C0C10] focus-visible:outline-none dark:border-white/12 dark:bg-[#141822] dark:text-[#F2F4F8]"
                        />
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label className="block text-[10.5px] font-semibold text-[#6C7689] dark:text-[#848FA3]">
                            السعر (ج.م)
                          </label>
                          <input
                            type="number"
                            min={10}
                            dir="ltr"
                            value={priceVal}
                            onChange={(e) =>
                              updateField(pkg.id, { priceEgp: Math.max(10, Number(e.target.value) || 0) })
                            }
                            className="font-mono-num mt-1 min-h-[36px] w-full rounded-xl border border-[#14171F]/12 bg-white px-2 text-center text-xs font-extrabold text-[#B5141C] focus-visible:border-[#8C0C10] focus-visible:outline-none dark:border-white/12 dark:bg-[#141822] dark:text-[#F28489]"
                          />
                        </div>
                        <div>
                          <label className="block text-[10.5px] font-semibold text-[#6C7689] dark:text-[#848FA3]">
                            قبل الخصم
                          </label>
                          <input
                            type="number"
                            min={0}
                            dir="ltr"
                            value={origVal || ''}
                            placeholder="—"
                            onChange={(e) =>
                              updateField(pkg.id, {
                                originalPriceEgp: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="font-mono-num mt-1 min-h-[36px] w-full rounded-xl border border-[#14171F]/12 bg-white px-2 text-center text-xs font-semibold text-[#6C7689] focus-visible:border-[#8C0C10] focus-visible:outline-none dark:border-white/12 dark:bg-[#141822] dark:text-[#848FA3]"
                          />
                        </div>
                        <div>
                          <label className="block text-[10.5px] font-semibold text-[#6C7689] dark:text-[#848FA3]">
                            هدية (+)
                          </label>
                          <input
                            type="number"
                            min={0}
                            dir="ltr"
                            value={bonusVal}
                            onChange={(e) =>
                              updateField(pkg.id, { bonusUc: Math.max(0, Number(e.target.value) || 0) })
                            }
                            className="font-mono-num mt-1 min-h-[36px] w-full rounded-xl border border-[#14171F]/12 bg-white px-2 text-center text-xs font-extrabold text-[#14171F] focus-visible:border-[#8C0C10] focus-visible:outline-none dark:border-white/12 dark:bg-[#141822] dark:text-[#F2F4F8]"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="flex items-center gap-1 text-[10.5px] font-semibold text-[#6C7689] dark:text-[#848FA3]">
                          <Gift className="h-3 w-3" />
                          <span>شارة العرض</span>
                        </label>
                        <input
                          type="text"
                          value={badgeVal}
                          onChange={(e) => updateField(pkg.id, { promoBadgeAr: e.target.value })}
                          placeholder="الأكثر مبيعاً / هدية..."
                          className="mt-1 min-h-[34px] w-full rounded-xl border border-[#14171F]/12 bg-white px-3 text-[11.5px] font-semibold text-[#14171F] focus-visible:border-[#8C0C10] focus-visible:outline-none dark:border-white/12 dark:bg-[#141822] dark:text-[#F2F4F8]"
                        />
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

/* ============================================================================
 * 2. SPLIT 2-CARD ACCOUNTS & CUSTOMERS HUB -> CLEAN LISTS & DETAIL DRAWERS
 * ============================================================================ */
interface CustomerLedgerRecord {
  key: string;
  playerId: string;
  playerName: string;
  customerName: string;
  phone: string;
  gameTitleAr: string;
  ordersCount: number;
  completedCount: number;
  totalUc: number;
  totalEgp: number;
  lastOrderIso: string;
  orders: StoreOrder[];
}

interface RegisteredAccountEntry {
  uid: string;
  displayName: string;
  email: string;
  role: 'admin' | 'customer';
  source: 'managed' | 'google_orders';
  createdAtIso?: string;
  orders: StoreOrder[];
  totalUc: number;
  totalEgp: number;
  lastOrderIso: string;
  playerIds: string[];
}

export function AdminAccountsPanel({
  orders,
}: {
  authUser: AppUser | null;
  isAdmin: boolean;
  orders: readonly StoreOrder[];
}) {
  // 2-card entry hub -> 'accounts' list OR 'customers' list
  const [viewMode, setViewMode] = useState<'hub' | 'accounts' | 'customers'>('hub');
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'admin' | 'customer'>('all');
  const [selectedAccountUid, setSelectedAccountUid] = useState<string | null>(null);
  const [selectedCustomerKey, setSelectedCustomerKey] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Subtle Icon-Triggered Add Account Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [managedAccounts, setManagedAccounts] = useState<ManagedAccountRecord[]>([]);
  const [loadingAccounts, setLoadingAccounts] = useState<boolean>(true);
  const [createName, setCreateName] = useState('');
  const [createEmail, setCreateEmail] = useState('');
  const [createPassword, setCreatePassword] = useState('');
  const [createRole, setCreateRole] = useState<'customer' | 'admin'>('customer');
  const [createBusy, setCreateBusy] = useState(false);
  const [roleBusyUid, setRoleBusyUid] = useState<string | null>(null);
  const [accountNotice, setAccountNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    setLoadingAccounts(true);
    void fetchManagedAccounts().then((list) => {
      if (!active) return;
      setManagedAccounts(list);
      setLoadingAccounts(false);
    });
    return () => {
      active = false;
    };
  }, []);

  // Close the add-account form with Escape
  useEffect(() => {
    if (!showAddModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowAddModal(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showAddModal]);

  const handleCreateAccount = async (e: FormEvent) => {
    e.preventDefault();
    setAccountNotice(null);
    setCreateBusy(true);
    try {
      const updated = await createManagedAccount({
        name: createName.trim(),
        email: createEmail.trim(),
        password: createPassword,
        role: createRole,
      });
      setManagedAccounts(updated);
      setCreateName('');
      setCreateEmail('');
      setCreatePassword('');
      setCreateRole('customer');
      setShowAddModal(false);
      setAccountNotice({
        type: 'success',
        text: 'تم إنشاء الحساب بنجاح وإضافته لقائمة الحسابات المسجّلة.',
      });
    } catch (err) {
      setAccountNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'تعذر إنشاء الحساب — راجع البيانات.',
      });
    } finally {
      setCreateBusy(false);
    }
  };

  const handleToggleRole = async (acc: RegisteredAccountEntry) => {
    if (acc.source !== 'managed') return;
    setRoleBusyUid(acc.uid);
    setAccountNotice(null);
    try {
      const nextRole = acc.role === 'admin' ? 'customer' : 'admin';
      const updated = await updateManagedAccountRole(acc.uid, nextRole);
      setManagedAccounts(updated);
      setAccountNotice({
        type: 'success',
        text: `تم تحديث صلاحية ${acc.displayName} إلى «${nextRole === 'admin' ? 'مشرف إدارة' : 'عميل'}».`,
      });
    } catch {
      setAccountNotice({ type: 'error', text: 'تعذر تحديث صلاحية الحساب حالياً.' });
    } finally {
      setRoleBusyUid(null);
    }
  };

  const handleDeleteAccount = async (uid: string) => {
    setAccountNotice(null);
    try {
      const updated = await deleteManagedAccount(uid);
      setManagedAccounts(updated);
      if (selectedAccountUid === uid) setSelectedAccountUid(null);
      setAccountNotice({ type: 'success', text: 'تم حذف الحساب من السجل.' });
    } catch {
      setAccountNotice({ type: 'error', text: 'تعذر حذف الحساب حالياً.' });
    }
  };

  // 1) REGISTERED ACCOUNTS ONLY (Signed-in Google/Store accounts — NOT guest ID-only buyers)
  const registeredAccounts = useMemo<RegisteredAccountEntry[]>(() => {
    const map = new Map<string, RegisteredAccountEntry>();

    for (const acc of managedAccounts) {
      map.set(acc.uid, {
        uid: acc.uid,
        displayName: acc.displayName,
        email: acc.email,
        role: acc.role,
        source: 'managed',
        createdAtIso: acc.createdAtIso,
        orders: [],
        totalUc: 0,
        totalEgp: 0,
        lastOrderIso: acc.createdAtIso || '',
        playerIds: [],
      });
    }

    for (const ord of orders) {
      const uid = ord.ownerUid?.trim();
      if (!uid || uid === 'guest' || uid === 'anonymous') continue;
      let entry = map.get(uid);
      if (!entry) {
        entry = {
          uid,
          displayName: ord.customerName?.trim() || 'حساب Google مسجّل',
          email: '',
          role: 'customer',
          source: 'google_orders',
          orders: [],
          totalUc: 0,
          totalEgp: 0,
          lastOrderIso: ord.createdAtIso,
          playerIds: [],
        };
        map.set(uid, entry);
      }
      entry.orders.push(ord);
      if (ord.status !== 'rejected') {
        entry.totalUc += ord.totalUc;
        entry.totalEgp += ord.totalEgp;
      }
      if (ord.createdAtIso > entry.lastOrderIso) {
        entry.lastOrderIso = ord.createdAtIso;
      }
      if (ord.playerId && !entry.playerIds.includes(ord.playerId)) {
        entry.playerIds.push(ord.playerId);
      }
    }

    return Array.from(map.values()).sort((a, b) => {
      if (b.totalEgp !== a.totalEgp) return b.totalEgp - a.totalEgp;
      return b.lastOrderIso.localeCompare(a.lastOrderIso);
    });
  }, [managedAccounts, orders]);

  // 2) ID BUYERS / TOP-UP CUSTOMERS (Grouped by PUBG ID, sorted by latest top-up first)
  const customerLedger = useMemo<CustomerLedgerRecord[]>(() => {
    const map = new Map<string, CustomerLedgerRecord>();
    for (const ord of orders) {
      const key = ord.playerId || ord.orderNumber;
      const phone = resolveOrderCustomerPhone(ord);
      const existing = map.get(key);
      if (existing) {
        existing.ordersCount += 1;
        if (ord.status === 'completed') existing.completedCount += 1;
        if (ord.status !== 'rejected') {
          existing.totalUc += ord.totalUc;
          existing.totalEgp += ord.totalEgp;
        }
        if (!existing.phone && phone) existing.phone = phone;
        if (ord.createdAtIso > existing.lastOrderIso) {
          existing.lastOrderIso = ord.createdAtIso;
          existing.playerName = ord.playerName || existing.playerName;
        }
        existing.orders.push(ord);
      } else {
        map.set(key, {
          key,
          playerId: ord.playerId,
          playerName: ord.playerName,
          customerName: ord.customerName || 'عميل شحن ID',
          phone,
          gameTitleAr: ord.gameTitleAr,
          ordersCount: 1,
          completedCount: ord.status === 'completed' ? 1 : 0,
          totalUc: ord.status !== 'rejected' ? ord.totalUc : 0,
          totalEgp: ord.status !== 'rejected' ? ord.totalEgp : 0,
          lastOrderIso: ord.createdAtIso,
          orders: [ord],
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => b.lastOrderIso.localeCompare(a.lastOrderIso));
  }, [orders]);

  // Statistics for Registered Accounts
  const accountStats = useMemo(() => {
    const activeWithOrders = registeredAccounts.filter((a) => a.orders.length > 0).length;
    const totalSpend = registeredAccounts.reduce((sum, a) => sum + a.totalEgp, 0);
    const totalUc = registeredAccounts.reduce((sum, a) => sum + a.totalUc, 0);
    const avgSpend = activeWithOrders > 0 ? Math.round(totalSpend / activeWithOrders) : 0;
    return {
      total: registeredAccounts.length,
      activeWithOrders,
      totalSpend,
      totalUc,
      avgSpend,
    };
  }, [registeredAccounts]);

  // Statistics for ID Customers
  const customerStats = useMemo(() => {
    const vipCount = customerLedger.filter((c) => c.totalEgp >= 1000).length;
    const totalUc = customerLedger.reduce((sum, c) => sum + c.totalUc, 0);
    const totalOrders = customerLedger.reduce((sum, c) => sum + c.ordersCount, 0);
    return {
      totalIds: customerLedger.length,
      vipCount,
      totalUc,
      totalOrders,
    };
  }, [customerLedger]);

  const filteredAccounts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return registeredAccounts.filter((acc) => {
      if (roleFilter !== 'all' && acc.role !== roleFilter) return false;
      if (!q) return true;
      return (
        acc.displayName.toLowerCase().includes(q) ||
        acc.email.toLowerCase().includes(q) ||
        acc.playerIds.some((id) => id.includes(q))
      );
    });
  }, [registeredAccounts, roleFilter, searchQuery]);

  const filteredCustomers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return customerLedger;
    return customerLedger.filter(
      (c) =>
        c.playerName.toLowerCase().includes(q) ||
        c.playerId.includes(q) ||
        c.customerName.toLowerCase().includes(q) ||
        c.phone.includes(q),
    );
  }, [customerLedger, searchQuery]);

  const selectedAccount = useMemo(
    () => registeredAccounts.find((a) => a.uid === selectedAccountUid) ?? null,
    [registeredAccounts, selectedAccountUid],
  );

  const selectedCustomer = useMemo(
    () => customerLedger.find((c) => c.key === selectedCustomerKey) ?? null,
    [customerLedger, selectedCustomerKey],
  );

  return (
    <section className="mx-auto max-w-5xl space-y-5 text-right">
      {accountNotice && (
        <p
          role={accountNotice.type === 'error' ? 'alert' : 'status'}
          className={`rounded-xl px-4 py-2.5 text-xs font-bold ${
            accountNotice.type === 'success'
              ? 'bg-[#14171F] text-white dark:bg-[#F2F4F8] dark:text-[#14171F]'
              : 'btn-crimson-gradient text-white'
          }`}
        >
          {accountNotice.text}
        </p>
      )}

      {/* ==================== CENTERED MATERIAL UI TOP NAVIGATION BAR ==================== */}
      <div className="rounded-[22px] border border-[#14171F]/10 bg-white/95 px-3.5 py-2 shadow-xs backdrop-blur-md dark:border-white/10 dark:bg-[#141822]/92">
        <div className="grid grid-cols-1 items-center gap-2 md:grid-cols-12">
          <div className="hidden md:col-span-3 md:flex">
            <Chip
              size="small"
              color="primary"
              variant="outlined"
              label={`${accountStats.total + customerStats.totalIds} سجل نشط`}
              sx={{ fontSize: '0.68rem' }}
            />
          </div>

          <div className="flex justify-center md:col-span-6">
            <Tabs
              value={viewMode}
              onChange={(_, nextMode: 'hub' | 'accounts' | 'customers') => {
                setViewMode(nextMode);
                setSelectedAccountUid(null);
                setSelectedCustomerKey(null);
                setSearchQuery('');
              }}
              variant="scrollable"
              scrollButtons="auto"
              sx={{ '& .MuiTabs-flexContainer': { justifyContent: 'center' }, minHeight: 38 }}
            >
              <Tab value="hub" label="نظرة عامة" sx={{ minHeight: 38, py: 0.75 }} />
              <Tab
                value="accounts"
                label={`الحسابات المسجّلة (${accountStats.total})`}
                sx={{ minHeight: 38, py: 0.75 }}
              />
              <Tab
                value="customers"
                label={`العملاء والأيديهات (${customerStats.totalIds})`}
                sx={{ minHeight: 38, py: 0.75 }}
              />
            </Tabs>
          </div>

          <div className="flex justify-end md:col-span-3">
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              aria-label="إضافة حساب جديد"
              className="tap-press inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#14171F]/12 bg-[#F4F6FA] px-3 text-[11px] font-extrabold text-[#0F172A] transition hover:border-[#990F17]/45 hover:text-[#990F17] dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>إضافة حساب</span>
            </button>
          </div>
        </div>
      </div>

      {/* ==================== ENTRY HUB: 2 SYMMETRICAL ADAPTIVE MAGIC CARDS ==================== */}
      {viewMode === 'hub' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {/* CARD 1: REGISTERED ACCOUNTS (Adaptive Light Frost / Dark Obsidian — Zero Forced Dark Card!) */}
          <MagicCard
            onClick={() => {
              setViewMode('accounts');
              setSearchQuery('');
            }}
            gradientFrom="#990F17"
            gradientTo="#E3BE68"
            className="hover:-translate-y-0.5"
          >
            <BorderBeam size={110} duration={11} colorFrom="#990F17" colorTo="#E3BE68" borderWidth={1.5} />
            <div className="relative flex min-h-[290px] flex-col items-center justify-between overflow-hidden p-5 text-center sm:p-6">
              <Chip
                icon={<Shield className="h-3.5 w-3.5" />}
                color="primary"
                variant="outlined"
                label="حسابات مسجّلة بدخول Google"
                sx={{ fontSize: '0.72rem' }}
              />

              <div className="my-3">
                <p className="font-mono-num text-4xl font-black leading-none text-[#0F172A] dark:text-white">
                  <NumberTicker value={accountStats.total} />
                </p>
                <h3 className="font-display mt-2 text-lg font-black text-[#0F172A] dark:text-[#F2F4F8]">
                  الحسابات المسجّلة
                </h3>
                <p className="mx-auto mt-1 max-w-xs text-xs text-[#5B6478] dark:text-[#94A0B4]">
                  متابعة الحسابات، صلاحيات المشرفين، وإحصائيات الإنفاق لكل مستخدم.
                </p>
              </div>

              <div className="grid w-full grid-cols-3 gap-2 rounded-2xl bg-[#F4F6FA] p-3 text-center dark:bg-[#0E1118]">
                <div>
                  <p className="text-[10px] font-bold text-[#64748B]">حسابات نشطة</p>
                  <p className="font-mono-num mt-0.5 text-sm font-black text-[#0F172A] dark:text-white">
                    {accountStats.activeWithOrders}
                  </p>
                </div>
                <div className="border-x border-[#14171F]/8 px-1.5 dark:border-white/10">
                  <p className="text-[10px] font-bold text-[#64748B]">شدات الحسابات</p>
                  <p className="font-mono-num mt-0.5 text-sm font-black text-[#9E741F] dark:text-[#E3BE68]">
                    {formatUc(accountStats.totalUc)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-[#64748B]">إجمالي الإنفاق</p>
                  <p className="font-mono-num mt-0.5 text-sm font-black text-[#990F17] dark:text-[#F28489]">
                    {formatEgp(accountStats.totalSpend)}
                  </p>
                </div>
              </div>

              <span className="mt-3 inline-flex items-center gap-1 text-xs font-extrabold text-[#990F17] dark:text-[#F28489]">
                <span>فتح قائمة الحسابات</span>
                <ChevronLeft className="h-4 w-4" />
              </span>
            </div>
          </MagicCard>

          {/* CARD 2: ID TOP-UP CUSTOMERS */}
          <MagicCard
            onClick={() => {
              setViewMode('customers');
              setSearchQuery('');
            }}
            gradientFrom="#9E741F"
            gradientTo="#15803D"
            className="hover:-translate-y-0.5"
          >
            <div className="relative flex min-h-[290px] flex-col items-center justify-between overflow-hidden p-5 text-center sm:p-6">
              <Chip
                icon={<Users className="h-3.5 w-3.5" />}
                color="secondary"
                variant="outlined"
                label="سجل شحن الأيديهات (ID)"
                sx={{ fontSize: '0.72rem' }}
              />

              <div className="my-3">
                <p className="font-mono-num text-4xl font-black leading-none text-[#0F172A] dark:text-white">
                  <NumberTicker value={customerStats.totalIds} />
                </p>
                <h3 className="font-display mt-2 text-lg font-black text-[#0F172A] dark:text-[#F2F4F8]">
                  العملاء والأيديهات
                </h3>
                <p className="mx-auto mt-1 max-w-xs text-xs text-[#5B6478] dark:text-[#94A0B4]">
                  سجل اللاعبين مرتّب بأحدث شحنة مع تفاصيل كل عميل وكبار الـ VIP.
                </p>
              </div>

              <div className="grid w-full grid-cols-3 gap-2 rounded-2xl bg-[#F4F6FA] p-3 text-center dark:bg-[#0E1118]">
                <div>
                  <p className="text-[10px] font-bold text-[#64748B]">عمليات الشحن</p>
                  <p className="font-mono-num mt-0.5 text-sm font-black text-[#0F172A] dark:text-white">
                    {customerStats.totalOrders}
                  </p>
                </div>
                <div className="border-x border-[#14171F]/8 px-1.5 dark:border-white/10">
                  <p className="text-[10px] font-bold text-[#64748B]">عملاء VIP</p>
                  <p className="font-mono-num mt-0.5 text-sm font-black text-[#9E741F] dark:text-[#E3BE68]">
                    {customerStats.vipCount}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-[#64748B]">إجمالي الشدات</p>
                  <p className="font-mono-num mt-0.5 text-sm font-black text-[#15803D] dark:text-[#86EFAC]">
                    {formatUc(customerStats.totalUc)}
                  </p>
                </div>
              </div>

              <span className="mt-3 inline-flex items-center gap-1 text-xs font-extrabold text-[#9E741F] dark:text-[#E3BE68]">
                <span>فتح قائمة العملاء والأيديهات</span>
                <ChevronLeft className="h-4 w-4" />
              </span>
            </div>
          </MagicCard>
        </div>
      )}

      {/* ==================== VIEW 1: REGISTERED ACCOUNTS (LIST OR DETAIL PAGE) ==================== */}
      {viewMode === 'accounts' && (
        selectedAccount ? (
          /* -------- ACCOUNT DETAIL PAGE (INLINE, MODE-AWARE) -------- */
          <div className="space-y-4">
            {/* Page Header Bar */}
            <div className="rp-admin-surface flex flex-wrap items-center justify-between gap-3 rounded-[20px] px-4 py-3">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setSelectedAccountUid(null)}
                  className="tap-press inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-[#14171F]/12 bg-white px-3 text-xs font-bold text-[#14171F] dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
                >
                  <ArrowRight className="h-3.5 w-3.5" />
                  <span>رجوع للقائمة</span>
                </button>
                <h2 className="font-display text-sm font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                  ملف الحساب المسجّل
                </h2>
              </div>

              {selectedAccount.source === 'managed' && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={roleBusyUid === selectedAccount.uid}
                    onClick={() => void handleToggleRole(selectedAccount)}
                    className="tap-press inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-xl border border-[#14171F]/12 bg-white px-3 text-[11px] font-bold text-[#14171F] hover:border-[#8C0C10]/40 hover:text-[#8C0C10] disabled:opacity-50 dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
                  >
                    <UserCheck className="h-3.5 w-3.5" />
                    <span>
                      {selectedAccount.role === 'admin' ? 'تحويل لعميل' : 'ترقية لمشرف'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteAccount(selectedAccount.uid)}
                    className="tap-press flex h-9 w-9 items-center justify-center rounded-xl bg-[#8C0C10]/10 text-[#8C0C10] transition-colors hover:bg-[#8C0C10]/15 dark:bg-[#F28489]/12 dark:text-[#F28489]"
                    title="حذف الحساب"
                    aria-label="حذف الحساب"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>

            {/* Identity Card */}
            <div className="rp-admin-surface relative overflow-hidden rounded-[24px] p-5 sm:p-6">
              <img
                src={PUBG_OFFICIAL_PHARAOH_ASSET}
                alt=""
                aria-hidden="true"
                style={LEFT_FADE_MASK}
                className="pointer-events-none absolute inset-y-0 left-0 h-full w-[70%] object-cover object-left opacity-[0.10] dark:opacity-[0.18]"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-l from-white/95 via-white/85 to-white/40 dark:from-[#141822] dark:via-[#141822]/88 dark:to-[#141822]/50" />

              <div dir="ltr" className="relative z-10 flex items-center gap-4 sm:gap-5">
                <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#14171F]/10 bg-gradient-to-br from-[#A5121A] to-[#5A070B] sm:h-24 sm:w-24 dark:border-white/12">
                  <img
                    src={PUBG_GLOBAL_HELMET_ASSET}
                    alt=""
                    aria-hidden="true"
                    className="h-full w-full object-contain object-bottom"
                  />
                </div>
                <div dir="rtl" className="min-w-0 flex-1 text-right">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display truncate text-lg font-extrabold text-[#14171F] sm:text-xl dark:text-[#F2F4F8]">
                      {selectedAccount.displayName}
                    </h3>
                    <span
                      className={`rounded-lg px-2 py-0.5 text-[10px] font-bold ${
                        selectedAccount.role === 'admin'
                          ? 'bg-[#8C0C10]/10 text-[#8C0C10] dark:bg-[#F28489]/15 dark:text-[#F28489]'
                          : 'bg-[#14171F]/[0.06] text-[#475061] dark:bg-white/10 dark:text-[#B4BCCB]'
                      }`}
                    >
                      {selectedAccount.role === 'admin' ? 'مشرف إدارة' : 'حساب عميل'}
                    </span>
                  </div>
                  <p
                    dir="ltr"
                    className="font-mono-num mt-1 truncate text-right text-[11.5px] font-semibold text-[#6C7689] dark:text-[#848FA3]"
                  >
                    {selectedAccount.email || `UID: ${selectedAccount.uid}`}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10.5px] font-bold">
                    <span className="inline-flex items-center gap-1 rounded-lg border border-[#14171F]/8 bg-[#F7F8FA] px-2 py-0.5 text-[#475061] dark:border-white/10 dark:bg-white/[0.06] dark:text-[#B4BCCB]">
                      <Shield className="h-3 w-3 text-[#8C0C10] dark:text-[#F28489]" />
                      {selectedAccount.source === 'managed'
                        ? 'حساب مُدار يدوياً'
                        : 'حساب مسجّل بجوجل'}
                    </span>
                    {selectedAccount.playerIds.length > 0 && (
                      <span
                        dir="ltr"
                        className="font-mono-num inline-flex items-center rounded-lg border border-[#14171F]/8 bg-[#F7F8FA] px-2 py-0.5 text-[#475061] dark:border-white/10 dark:bg-white/[0.06] dark:text-[#B4BCCB]"
                      >
                        ID: {selectedAccount.playerIds[0]}
                        {selectedAccount.playerIds.length > 1
                          ? ` +${selectedAccount.playerIds.length - 1}`
                          : ''}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rp-admin-subcard rounded-[18px] p-4">
                <p className="text-[11px] font-semibold text-[#6C7689] dark:text-[#848FA3]">
                  إجمالي الطلبات
                </p>
                <p className="font-mono-num mt-1 text-xl font-black text-[#14171F] dark:text-[#F2F4F8]">
                  {selectedAccount.orders.length}
                </p>
              </div>
              <div className="rp-admin-subcard rounded-[18px] p-4">
                <p className="text-[11px] font-semibold text-[#6C7689] dark:text-[#848FA3]">
                  طلبات مكتملة
                </p>
                <p className="font-mono-num mt-1 text-xl font-black text-[#1F6B45] dark:text-[#8FD3AC]">
                  {selectedAccount.orders.filter((o) => o.status === 'completed').length}
                </p>
              </div>
              <div className="rp-admin-subcard rounded-[18px] p-4">
                <p className="text-[11px] font-semibold text-[#6C7689] dark:text-[#848FA3]">
                  إجمالي الشدات
                </p>
                <p className="font-mono-num mt-1 text-xl font-black text-[#9A6E1B] dark:text-[#DFB962]">
                  {formatUc(selectedAccount.totalUc)}
                </p>
              </div>
              <div className="rp-admin-subcard rounded-[18px] p-4">
                <p className="text-[11px] font-semibold text-[#6C7689] dark:text-[#848FA3]">
                  إجمالي الإنفاق
                </p>
                <p className="font-mono-num mt-1 text-xl font-black text-[#14171F] dark:text-[#F2F4F8]">
                  {formatEgp(selectedAccount.totalEgp)}
                </p>
              </div>
            </div>

            {/* Orders Ledger */}
            <div className="rp-admin-surface rounded-[24px] p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#14171F]/8 pb-3 dark:border-white/10">
                <h3 className="font-display text-xs font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                  سجل طلبات هذا الحساب
                </h3>
                <span className="font-mono-num rounded-lg bg-[#14171F]/[0.06] px-2 py-0.5 text-[10.5px] font-bold text-[#475061] dark:bg-white/10 dark:text-[#B4BCCB]">
                  {selectedAccount.orders.length}
                </span>
              </div>

              {selectedAccount.orders.length === 0 ? (
                <p className="rp-admin-subcard mt-3 rounded-2xl p-6 text-center text-xs font-semibold text-[#6C7689] dark:text-[#848FA3]">
                  لا توجد عمليات شحن مسجّلة لهذا الحساب حتى الآن.
                </p>
              ) : (
                <div className="mt-3 space-y-2.5">
                  {selectedAccount.orders.map((ord) => (
                    <div key={ord.orderNumber} className="rp-admin-subcard rounded-2xl p-3.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          dir="ltr"
                          className="font-mono-num text-[11.5px] font-extrabold text-[#14171F] dark:text-[#F2F4F8]"
                        >
                          {ord.orderNumber}
                        </span>
                        <span
                          className={`rounded-lg px-2 py-0.5 text-[10px] font-bold ${getStatusChipClass(ord.status)}`}
                        >
                          {getShortStatusAr(ord.status)}
                        </span>
                      </div>
                      <p className="mt-1.5 text-[11.5px] font-semibold leading-relaxed text-[#475061] dark:text-[#A8B0BE]">
                        {ord.itemsSummaryAr}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[#14171F]/8 pt-2 text-[10.5px] text-[#6C7689] dark:border-white/8 dark:text-[#848FA3]">
                        <span dir="ltr" className="font-mono-num">
                          ID: {ord.playerId || '—'}
                        </span>
                        <span className="flex items-center gap-2.5">
                          <span>{new Date(ord.createdAtIso).toLocaleDateString('ar-EG')}</span>
                          <span className="font-mono-num text-[11.5px] font-black text-[#14171F] dark:text-[#F2F4F8]">
                            {formatEgp(ord.totalEgp)}
                          </span>
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          /* -------- REGISTERED ACCOUNTS LIST -------- */
          <div className="space-y-4">
            {/* Header & Controls */}
            <div className="rp-admin-surface flex flex-wrap items-center justify-between gap-3 rounded-[20px] px-4 py-3">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setViewMode('hub')}
                  className="tap-press inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-[#14171F]/12 bg-white px-3 text-xs font-bold text-[#14171F] dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
                >
                  <ArrowRight className="h-3.5 w-3.5" />
                  <span>رجوع</span>
                </button>
                <h2 className="font-display text-sm font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                  قائمة الحسابات المسجّلة ({filteredAccounts.length})
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative w-52 sm:w-64">
                  <Search className="pointer-events-none absolute top-1/2 right-3 h-3.5 w-3.5 -translate-y-1/2 text-[#6C7689]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="بحث بالاسم أو الإيميل..."
                    className="min-h-[36px] w-full rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] pr-8 pl-3 text-xs font-semibold text-[#14171F] focus-visible:border-[#8C0C10] focus-visible:outline-none dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
                  />
                </div>

                <div className="inline-flex rounded-xl bg-[#EAEDF2] p-0.5 text-[11px] font-bold dark:bg-[#1B202D]">
                  {(
                    [
                      { id: 'all', label: 'الكل' },
                      { id: 'customer', label: 'عملاء' },
                      { id: 'admin', label: 'مشرفون' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setRoleFilter(f.id)}
                      className={`rounded-lg px-2.5 py-1.5 ${
                        roleFilter === f.id
                          ? 'bg-[#14171F] text-white dark:bg-[#F2F4F8] dark:text-[#14171F]'
                          : 'text-[#6C7689] dark:text-[#848FA3]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setShowAddModal(true)}
                  title="إضافة حساب يدوي"
                  aria-label="إضافة حساب يدوي"
                  className="tap-press flex h-9 w-9 items-center justify-center rounded-xl border border-[#14171F]/12 bg-white text-[#14171F] hover:border-[#8C0C10]/45 hover:text-[#8C0C10] dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
                >
                  <UserPlus className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Registered Accounts Statistics Strip */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rp-admin-surface rounded-[18px] p-4">
                <p className="text-[11px] font-semibold text-[#6C7689] dark:text-[#848FA3]">إجمالي الحسابات</p>
                <p className="font-mono-num mt-1 text-xl font-black text-[#14171F] dark:text-[#F2F4F8]">
                  {accountStats.total}
                </p>
              </div>
              <div className="rp-admin-surface rounded-[18px] p-4">
                <p className="text-[11px] font-semibold text-[#6C7689] dark:text-[#848FA3]">نشطون بطلبات</p>
                <p className="font-mono-num mt-1 text-xl font-black text-[#8C0C10] dark:text-[#F28489]">
                  {accountStats.activeWithOrders}
                </p>
              </div>
              <div className="rp-admin-surface rounded-[18px] p-4">
                <p className="text-[11px] font-semibold text-[#6C7689] dark:text-[#848FA3]">إجمالي إنفاق الحسابات</p>
                <p className="font-mono-num mt-1 text-xl font-black text-[#14171F] dark:text-[#F2F4F8]">
                  {formatEgp(accountStats.totalSpend)}
                </p>
              </div>
              <div className="rp-admin-surface rounded-[18px] p-4">
                <p className="text-[11px] font-semibold text-[#6C7689] dark:text-[#848FA3]">متوسط إنفاق الحساب</p>
                <p className="font-mono-num mt-1 text-xl font-black text-[#9A6E1B] dark:text-[#DFB962]">
                  {formatEgp(accountStats.avgSpend)}
                </p>
              </div>
            </div>

            {/* CLEAN LIST VIEW (ROWS — NOT CARDS) */}
            <div className="rp-admin-surface overflow-hidden rounded-[22px]">
              {loadingAccounts ? (
                <p className="p-8 text-center text-xs font-semibold text-[#6C7689]">
                  جاري تحميل الحسابات المسجّلة...
                </p>
              ) : filteredAccounts.length === 0 ? (
                <p className="p-8 text-center text-xs font-medium text-[#6C7689] dark:text-[#848FA3]">
                  لا توجد حسابات مسجّلة مطابقة للبحث حالياً — أي مستخدم يسجل دخول بحساب Google سيظهر هنا تلقائياً.
                </p>
              ) : (
                <div className="divide-y divide-[#14171F]/8 dark:divide-white/8">
                  {filteredAccounts.map((acc) => {
                    const initial = (acc.displayName || 'U').trim().charAt(0).toUpperCase();
                    return (
                      <button
                        key={acc.uid}
                        type="button"
                        onClick={() => setSelectedAccountUid(acc.uid)}
                        className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-right transition-colors hover:bg-[#F7F8FA] sm:px-5 dark:hover:bg-[#1B202D]/70"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-black ${
                              acc.role === 'admin'
                                ? 'btn-crimson-gradient text-white'
                                : 'bg-[#14171F] text-white dark:bg-[#F2F4F8] dark:text-[#14171F]'
                            }`}
                          >
                            {initial}
                          </span>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="truncate text-sm font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                                {acc.displayName}
                              </span>
                              <span
                                className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                                  acc.role === 'admin'
                                    ? 'btn-crimson-gradient text-white'
                                    : 'bg-[#EAEDF2] text-[#475061] dark:bg-white/10 dark:text-[#B4BCCB]'
                                }`}
                              >
                                {acc.role === 'admin' ? 'مشرف' : 'حساب عميل'}
                              </span>
                            </div>
                            <p dir="ltr" className="font-mono-num mt-0.5 truncate text-right text-[11px] text-[#6C7689] dark:text-[#848FA3]">
                              {acc.email || `Google UID · ${acc.uid.slice(0, 12)}`}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-4 sm:gap-6">
                          <div className="hidden text-center sm:block">
                            <p className="text-[10px] font-semibold text-[#6C7689]">الطلبات</p>
                            <p className="font-mono-num text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
                              {acc.orders.length}
                            </p>
                          </div>
                          <div className="hidden text-center md:block">
                            <p className="text-[10px] font-semibold text-[#6C7689]">الشدات</p>
                            <p className="font-mono-num text-xs font-black text-[#9A6E1B] dark:text-[#DFB962]">
                              {formatUc(acc.totalUc)} UC
                            </p>
                          </div>
                          <div className="text-left">
                            <p className="text-[10px] font-semibold text-[#6C7689]">الإجمالي</p>
                            <p className="font-mono-num text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
                              {formatEgp(acc.totalEgp)}
                            </p>
                          </div>
                          <ChevronLeft className="h-4 w-4 text-[#6C7689]" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )
      )}

      {/* ==================== VIEW 2: ID BUYERS / CUSTOMERS (LIST OR DETAIL PAGE) ==================== */}
      {viewMode === 'customers' && (
        selectedCustomer ? (
          /* -------- CUSTOMER DETAIL PAGE (BALANCED 3-ZONE + MAGIC UI CARDS) -------- */
          <div className="space-y-4">
            {/* Balanced 3-Zone Header Bar (Back RIGHT | Title CENTER | WhatsApp LEFT) */}
            <div className="grid grid-cols-1 items-center gap-3 rounded-[22px] border border-[#14171F]/10 bg-white/95 px-4 py-3 shadow-xs backdrop-blur-md sm:grid-cols-12 dark:border-white/10 dark:bg-[#141822]/92">
              <div className="flex items-center justify-start sm:col-span-4">
                <button
                  type="button"
                  onClick={() => setSelectedCustomerKey(null)}
                  className="tap-press inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#14171F]/12 bg-[#F4F6FA] px-3.5 text-xs font-extrabold text-[#0F172A] transition hover:border-[#990F17]/45 hover:text-[#990F17] dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
                >
                  <ArrowRight className="h-3.5 w-3.5 text-[#990F17]" />
                  <span>رجوع للقائمة</span>
                </button>
              </div>

              <div className="text-center sm:col-span-4">
                <h2 className="font-display text-sm font-black text-[#0F172A] dark:text-[#F2F4F8]">
                  تفاصيل العميل وسجل الشحن
                </h2>
              </div>

              <div className="flex items-center justify-end sm:col-span-4">
                {selectedCustomer.phone && buildWhatsAppUrl(selectedCustomer.phone) && (
                  <a
                    href={buildWhatsAppUrl(selectedCustomer.phone) ?? '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="tap-press inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-xl bg-[#15803D] px-3.5 text-xs font-extrabold text-white transition hover:bg-[#166534]"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    <span>واتساب العميل</span>
                  </a>
                )}
              </div>
            </div>

            {/* Identity MagicCard + BorderBeam */}
            <MagicCard gradientFrom="#9E741F" gradientTo="#990F17">
              <BorderBeam size={100} duration={11} colorFrom="#9E741F" colorTo="#990F17" borderWidth={1.4} />
              <div className="relative overflow-hidden p-5 sm:p-6">
                <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-right">
                  <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl border border-[#14171F]/10 bg-[#F4F6FA] shadow-xs sm:h-22 sm:w-22 dark:border-white/12 dark:bg-[#1B202D]">
                    <img
                      src={PUBG_GAME_ICON_ASSET}
                      alt="PUBG"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                      <h3 className="font-display truncate text-lg font-black text-[#0F172A] sm:text-xl dark:text-[#F2F4F8]">
                        {selectedCustomer.playerName}
                      </h3>
                      {selectedCustomer.totalEgp >= 1000 && (
                        <Chip
                          size="small"
                          color="secondary"
                          icon={<Crown className="h-3 w-3" />}
                          label="عميل VIP"
                          sx={{ height: 22, fontSize: '0.66rem' }}
                        />
                      )}
                    </div>

                    <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5 sm:justify-start">
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(selectedCustomer.playerId).catch(() => {});
                          setCopiedId(selectedCustomer.playerId);
                          window.setTimeout(() => setCopiedId(null), 1500);
                        }}
                        className="font-mono-num tap-press inline-flex items-center gap-1.5 rounded-xl border border-[#14171F]/10 bg-[#F4F6FA] px-2.5 py-1 text-xs font-extrabold text-[#0F172A] transition hover:border-[#990F17]/40 dark:border-white/10 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
                      >
                        <span dir="ltr">ID: {selectedCustomer.playerId}</span>
                        {copiedId === selectedCustomer.playerId ? (
                          <Check className="h-3.5 w-3.5 text-[#15803D]" />
                        ) : (
                          <Copy className="h-3.5 w-3.5 text-[#64748B]" />
                        )}
                      </button>

                      <Chip size="small" variant="outlined" label={selectedCustomer.gameTitleAr} sx={{ height: 26 }} />
                      {selectedCustomer.phone && (
                        <Chip
                          size="small"
                          variant="outlined"
                          label={selectedCustomer.phone}
                          sx={{ height: 26, direction: 'ltr' }}
                        />
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </MagicCard>

            {/* 4 Animated MagicCard KPIs */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <MagicCard>
                <div className="p-4 text-center">
                  <p className="text-[11px] font-bold text-[#64748B] dark:text-[#848FA3]">عمليات الشحن</p>
                  <p className="font-mono-num mt-1 text-2xl font-black text-[#0F172A] dark:text-[#F2F4F8]">
                    <NumberTicker value={selectedCustomer.ordersCount} />
                  </p>
                </div>
              </MagicCard>
              <MagicCard>
                <div className="p-4 text-center">
                  <p className="text-[11px] font-bold text-[#64748B] dark:text-[#848FA3]">شحنات مكتملة</p>
                  <p className="font-mono-num mt-1 text-2xl font-black text-[#15803D] dark:text-[#86EFAC]">
                    <NumberTicker value={selectedCustomer.completedCount} />
                  </p>
                </div>
              </MagicCard>
              <MagicCard>
                <div className="p-4 text-center">
                  <p className="text-[11px] font-bold text-[#64748B] dark:text-[#848FA3]">إجمالي الشدات</p>
                  <p className="font-mono-num mt-1 text-2xl font-black text-[#9E741F] dark:text-[#E3BE68]">
                    <NumberTicker value={selectedCustomer.totalUc} />
                  </p>
                </div>
              </MagicCard>
              <MagicCard>
                <div className="p-4 text-center">
                  <p className="text-[11px] font-bold text-[#64748B] dark:text-[#848FA3]">إجمالي الإنفاق</p>
                  <p className="font-mono-num mt-1 text-2xl font-black text-[#990F17] dark:text-[#F28489]">
                    {formatEgp(selectedCustomer.totalEgp)}
                  </p>
                </div>
              </MagicCard>
            </div>

            {/* Orders Ledger */}
            <div className="rp-admin-surface rounded-[24px] p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#14171F]/8 pb-3 dark:border-white/10">
                <h3 className="font-display text-xs font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                  جميع عمليات الشحن لهذا الـ ID
                </h3>
                <span className="font-mono-num rounded-lg bg-[#14171F]/[0.06] px-2 py-0.5 text-[10.5px] font-bold text-[#475061] dark:bg-white/10 dark:text-[#B4BCCB]">
                  {selectedCustomer.orders.length}
                </span>
              </div>

              <div className="mt-3 space-y-2.5">
                {selectedCustomer.orders.map((ord) => (
                  <div key={ord.orderNumber} className="rp-admin-subcard rounded-2xl p-3.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        dir="ltr"
                        className="font-mono-num text-[11.5px] font-extrabold text-[#14171F] dark:text-[#F2F4F8]"
                      >
                        {ord.orderNumber}
                      </span>
                      <span
                        className={`rounded-lg px-2 py-0.5 text-[10px] font-bold ${getStatusChipClass(ord.status)}`}
                      >
                        {getShortStatusAr(ord.status)}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[11.5px] font-semibold leading-relaxed text-[#475061] dark:text-[#A8B0BE]">
                      {ord.itemsSummaryAr}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[#14171F]/8 pt-2 text-[10.5px] text-[#6C7689] dark:border-white/8 dark:text-[#848FA3]">
                      <span>{new Date(ord.createdAtIso).toLocaleDateString('ar-EG')}</span>
                      <span className="font-mono-num text-[11.5px] font-black text-[#14171F] dark:text-[#F2F4F8]">
                        {formatEgp(ord.totalEgp)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          /* -------- CUSTOMERS LIST -------- */
          <div className="space-y-4">
            <div className="rp-admin-surface flex flex-wrap items-center justify-between gap-3 rounded-[20px] px-4 py-3">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setViewMode('hub')}
                  className="tap-press inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-[#14171F]/12 bg-white px-3 text-xs font-bold text-[#14171F] dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
                >
                  <ArrowRight className="h-3.5 w-3.5" />
                  <span>رجوع</span>
                </button>
                <h2 className="font-display text-sm font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                  سجل العملاء والأيديهات ({filteredCustomers.length})
                </h2>
              </div>

              <div className="relative w-full sm:w-72">
                <Search className="pointer-events-none absolute top-1/2 right-3 h-3.5 w-3.5 -translate-y-1/2 text-[#6C7689]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="بحث باسم اللاعب، ID، أو رقم الهاتف..."
                  className="min-h-[36px] w-full rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] pr-8 pl-3 text-xs font-semibold text-[#14171F] focus-visible:border-[#8C0C10] focus-visible:outline-none dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
                />
              </div>
            </div>

            {/* ID Customers Statistics Strip */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rp-admin-surface rounded-[18px] p-4">
                <p className="text-[11px] font-semibold text-[#6C7689] dark:text-[#848FA3]">إجمالي الأيديهات</p>
                <p className="font-mono-num mt-1 text-xl font-black text-[#14171F] dark:text-[#F2F4F8]">
                  {customerStats.totalIds}
                </p>
              </div>
              <div className="rp-admin-surface rounded-[18px] p-4">
                <p className="text-[11px] font-semibold text-[#6C7689] dark:text-[#848FA3]">عملاء VIP (+1,000)</p>
                <p className="font-mono-num mt-1 text-xl font-black text-[#9A6E1B] dark:text-[#DFB962]">
                  {customerStats.vipCount}
                </p>
              </div>
              <div className="rp-admin-surface rounded-[18px] p-4">
                <p className="text-[11px] font-semibold text-[#6C7689] dark:text-[#848FA3]">عمليات الشحن</p>
                <p className="font-mono-num mt-1 text-xl font-black text-[#14171F] dark:text-[#F2F4F8]">
                  {customerStats.totalOrders}
                </p>
              </div>
              <div className="rp-admin-surface rounded-[18px] p-4">
                <p className="text-[11px] font-semibold text-[#6C7689] dark:text-[#848FA3]">إجمالي الشدات</p>
                <p className="font-mono-num mt-1 text-xl font-black text-[#8C0C10] dark:text-[#F28489]">
                  {formatUc(customerStats.totalUc)}
                </p>
              </div>
            </div>

            {/* CLEAN LIST VIEW (ROWS — NOT CARDS, LATEST TOP-UPS FIRST) */}
            <div className="rp-admin-surface overflow-hidden rounded-[22px]">
              {filteredCustomers.length === 0 ? (
                <p className="p-8 text-center text-xs font-medium text-[#6C7689] dark:text-[#848FA3]">
                  لا توجد عمليات شحن أيديهات مطابقة للبحث حالياً.
                </p>
              ) : (
                <div className="divide-y divide-[#14171F]/8 dark:divide-white/8">
                  {filteredCustomers.map((c) => {
                    const isVip = c.totalEgp >= 1000;
                    return (
                      <button
                        key={c.key}
                        type="button"
                        onClick={() => setSelectedCustomerKey(c.key)}
                        className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-right transition-colors hover:bg-[#F7F8FA] sm:px-5 dark:hover:bg-[#1B202D]/70"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <img
                            src={PUBG_GAME_ICON_ASSET}
                            alt="PUBG"
                            className="h-10 w-10 shrink-0 rounded-xl border border-[#14171F]/10 object-cover dark:border-white/12"
                          />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="truncate text-sm font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                                {c.playerName}
                              </span>
                              {isVip && (
                                <span className="inline-flex items-center gap-0.5 rounded-md bg-[#B8862B]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#8A6116] dark:text-[#DFB962]">
                                  <Crown className="h-3 w-3" />
                                  VIP
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-[#6C7689] dark:text-[#848FA3]">
                              <span dir="ltr" className="font-mono-num font-bold">
                                ID: {c.playerId}
                              </span>
                              <span>·</span>
                              <span>{c.gameTitleAr}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-4 sm:gap-6">
                          <div className="hidden text-center sm:block">
                            <p className="text-[10px] font-semibold text-[#6C7689]">الشحنات</p>
                            <p className="font-mono-num text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
                              {c.ordersCount}
                            </p>
                          </div>
                          <div className="hidden text-center md:block">
                            <p className="text-[10px] font-semibold text-[#6C7689]">الشدات</p>
                            <p className="font-mono-num text-xs font-black text-[#9A6E1B] dark:text-[#DFB962]">
                              {formatUc(c.totalUc)} UC
                            </p>
                          </div>
                          <div className="text-left">
                            <p className="text-[10px] font-semibold text-[#6C7689]">الإجمالي</p>
                            <p className="font-mono-num text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
                              {formatEgp(c.totalEgp)}
                            </p>
                          </div>
                          <ChevronLeft className="h-4 w-4 text-[#6C7689]" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )
      )}

      {/* ==================== MODAL: ADD MANUAL ACCOUNT (ICON-TRIGGERED) ==================== */}
      {showAddModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="إضافة حساب جديد"
          onClick={() => setShowAddModal(false)}
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#07090E]/55 p-4 backdrop-blur-md"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => void handleCreateAccount(e)}
            className="my-auto w-full max-w-lg rounded-[24px] border border-[#14171F]/12 bg-white p-5 text-right shadow-2xl sm:p-6 dark:border-white/12 dark:bg-[#141822]"
          >
            <div className="flex items-center justify-between border-b border-[#14171F]/8 pb-3.5 dark:border-white/10">
              <div>
                <h3 className="font-display text-sm font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                  إضافة حساب جديد
                </h3>
                <p className="mt-0.5 text-[11px] text-[#6C7689] dark:text-[#848FA3]">
                  التسجيل العادي يتم تلقائياً من Google — استخدم هذا النموذج لإضافة مشرف أو حساب يدوي.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F4F6F9] text-[#475061] dark:bg-white/10 dark:text-[#B4BCCB]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-[11px] font-bold text-[#475061] dark:text-[#B4BCCB]">
                  الاسم الكامل
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={createName}
                  onChange={(e) => setCreateName(e.target.value)}
                  placeholder="مثال: أحمد طارق"
                  className="mt-1 min-h-[40px] w-full rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-3 text-xs font-semibold text-[#14171F] focus-visible:border-[#8C0C10] focus-visible:outline-none dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#475061] dark:text-[#B4BCCB]">
                  البريد الإلكتروني
                </label>
                <input
                  type="email"
                  dir="ltr"
                  required
                  value={createEmail}
                  onChange={(e) => setCreateEmail(e.target.value)}
                  placeholder="user@example.com"
                  className="mt-1 min-h-[40px] w-full rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-3 text-left text-xs font-semibold text-[#14171F] focus-visible:border-[#8C0C10] focus-visible:outline-none dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#475061] dark:text-[#B4BCCB]">
                  كلمة المرور
                </label>
                <input
                  type="password"
                  dir="ltr"
                  required
                  minLength={6}
                  value={createPassword}
                  onChange={(e) => setCreatePassword(e.target.value)}
                  placeholder="6 أحرف على الأقل"
                  className="mt-1 min-h-[40px] w-full rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-3 text-left text-xs font-semibold text-[#14171F] focus-visible:border-[#8C0C10] focus-visible:outline-none dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#475061] dark:text-[#B4BCCB]">
                  الصلاحية
                </label>
                <div className="mt-1 grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: 'customer', label: 'عميل' },
                      { id: 'admin', label: 'مشرف إدارة' },
                    ] as const
                  ).map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setCreateRole(r.id)}
                      className={`tap-press min-h-[40px] rounded-xl text-xs font-bold transition-all ${
                        createRole === r.id
                          ? 'rp-red-glass-card text-white'
                          : 'border border-[#14171F]/12 bg-[#F7F8FA] text-[#475061] dark:border-white/12 dark:bg-[#1B202D] dark:text-[#B4BCCB]'
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={createBusy}
              data-testid="admin-create-account-btn"
              className="tap-press btn-crimson-gradient mt-5 inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl px-5 text-xs font-bold text-white disabled:opacity-60"
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>{createBusy ? 'جاري الحفظ...' : 'حفظ وإضافة الحساب'}</span>
            </button>
          </form>
        </div>
      )}
    </section>
  );
}
