export interface GameItem {
  id: 'pubg-global' | 'pubg-kr';
  titleAr: string;
  subtitleEn: string;
  descriptionAr: string;
  statusTextAr: string;
  imageSrc: string;
  imageAlt: string;
  available: boolean;
  badgeTextAr?: string;
}

export type CatalogCategory = 'uc' | 'royale' | 'prime' | 'prime_plus' | 'wow' | 'kr_offers';

export interface UcPackage {
  id: string;
  category: CatalogCategory;
  ucAmount: number;
  bonusUc: number;
  tierLabelAr: string;
  priceEgp: number;
  originalPriceEgp?: number;
  promoBadgeAr?: string;
  isVip?: boolean;
  deliveryNoteAr: string;
  imageSrc: string;
  imageAlt: string;
}

export type CouponUnlockCondition =
  | 'all'
  | 'first_order'
  | 'vip_1000'
  | 'orders_count'
  | 'spend_amount';

export interface CouponOffer {
  code: string;
  titleAr: string;
  discountEgp: number;
  minOrderEgp: number;
  descriptionAr: string;
  active: boolean;
  unlockCondition: CouponUnlockCondition;
  unlockTargetValue?: number;
}

export interface SavedUserPreferences {
  savedPubgId: string;
  preferredProviderId: WalletProviderId;
  savedPhone?: string;
}

export type PaymentMethodId = 'instapay' | 'ewallet';
export type WalletProviderId = 'instapay' | 'vodafone' | 'orange' | 'etisalat' | 'wepay';

export interface PaymentMethodInfo {
  id: PaymentMethodId;
  providerId: WalletProviderId;
  nameAr: string;
  shortEn: string;
  subtitleAr: string;
  feeEgp: number;
  feeLabelAr: string;
  accountLabelAr: string;
  accountValue: string;
  secondaryAccountLabelAr?: string;
  secondaryAccountValue?: string;
  recipientNameAr: string;
  instructionsAr: string;
}

export interface VerifiedPlayer {
  playerId: string;
  playerName: string;
  serverAr: string;
  helmetImageSrc: string;
  source?: 'midasbuy' | 'id_verified';
}

export type OrderStatus = 'pending_review' | 'processing' | 'completed' | 'rejected';

export interface StoreOrder {
  orderNumber: string;
  ownerUid?: string;
  customerName?: string;
  customerPhone?: string;
  createdAtIso: string;
  updatedAtIso?: string;
  gameId?: 'pubg-global' | 'pubg-kr';
  gameTitleAr: string;
  playerId: string;
  playerName: string;
  packageId?: string;
  totalUc: number;
  totalEgp: number;
  itemsSummaryAr: string;
  paymentMethod: PaymentMethodId;
  walletProvider: string;
  senderAccount: string;
  transferRef: string;
  receiptName: string;
  receiptPreviewUrl?: string;
  status: OrderStatus;
  adminNote?: string;
  source?: 'cloud' | 'local';
}

export interface PublicTrackingRecord {
  orderNumber: string;
  gameTitleAr: string;
  playerName: string;
  itemsSummaryAr: string;
  totalUc: number;
  totalEgp: number;
  status: OrderStatus;
  adminNote: string;
  updatedAtIso: string;
}

export interface CartEntry {
  packageId: string;
  quantity: number;
}

export interface StoreNotification {
  id: string;
  titleAr: string;
  bodyAr: string;
  timeAr: string;
}

export interface CustomerReview {
  id: string;
  authorUid?: string;
  nameAr: string;
  cityAr: string;
  packAr: string;
  deliveryMinutes: number;
  commentAr: string;
  rating: number;
  verifiedDateAr: string;
  source?: 'cloud' | 'default';
}

export interface StoreSettings {
  whatsappNumber: string;
  instapayAccount: string;
  instapayRecipient: string;
  ewalletNumber: string;
  ewalletRecipient: string;
}

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  whatsappNumber: '',
  instapayAccount: 'redpower15@instapay',
  instapayRecipient: 'Red Power Egypt Store',
  ewalletNumber: '01002349665',
  ewalletRecipient: 'Red Power للمدفوعات',
};

export function getPaymentProviders(
  settings?: Partial<StoreSettings> | null,
): PaymentMethodInfo[] {
  const instaAcc = settings?.instapayAccount?.trim() || DEFAULT_STORE_SETTINGS.instapayAccount;
  const instaRec = settings?.instapayRecipient?.trim() || DEFAULT_STORE_SETTINGS.instapayRecipient;
  const walletNum = settings?.ewalletNumber?.trim() || DEFAULT_STORE_SETTINGS.ewalletNumber;
  const walletRec = settings?.ewalletRecipient?.trim() || DEFAULT_STORE_SETTINGS.ewalletRecipient;

  return PAYMENT_PROVIDERS.map((p) =>
    p.providerId === 'instapay'
      ? {
          ...p,
          accountValue: instaAcc,
          secondaryAccountLabelAr: 'أو التحويل برقم الهاتف على إنستا باي',
          secondaryAccountValue: walletNum,
          recipientNameAr: instaRec,
        }
      : { ...p, accountValue: walletNum, recipientNameAr: walletRec },
  );
}

export function buildWhatsAppUrl(rawNumber: string, message?: string): string | null {
  const digits = rawNumber.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 16) return null;
  const intl = digits.startsWith('01') && digits.length === 11 ? `2${digits}` : digits;
  const base = `https://wa.me/${intl}`;
  if (!message?.trim()) return base;
  return `${base}?text=${encodeURIComponent(message.trim())}`;
}

export interface FaqItem {
  id: string;
  questionAr: string;
  answerAr: string;
}

export type PolicyKey = 'refund' | 'terms' | 'privacy' | 'faq';

export interface PolicyDocument {
  key: PolicyKey;
  titleAr: string;
  updatedAr: string;
  sections: ReadonlyArray<{ headingAr: string; bodyAr: string }>;
}

// Blueprint-synced validation patterns
export const ORDER_NUMBER_PATTERN = /^RP-[0-9]{4,10}$/;
export const PUBG_ID_PATTERN = /^[0-9]{8,12}$/;

// Optimized WebP visual assets (auto-generated by scripts/optimize-images.mjs)
const assetBasePath = import.meta.env?.BASE_URL ?? '/';
const assetPath = (path: string) => `${assetBasePath}${path}`;

export const PUBG_HERO_ERANGEL_ASSET = assetPath('assets/opt/pubg_hero_erangel_keyart-480w.webp');
export const PUBG_FROST_MODE_ASSET = assetPath('assets/opt/pubg_frost_mode_keyart-640w.webp');
export const PUBG_GLOBAL_HELMET_ASSET = assetPath('assets/opt/pubg_global_lvl3_cutout-340w.webp');
export const PUBG_GLOBAL_CLASSIC_ASSET = assetPath(
  'assets/opt/pubg_global_classic_cutout-300w.webp',
);
export const PUBG_KR_MYTHIC_ASSET = assetPath('assets/opt/pubg_kr_mythic_cutout-300w.webp');
export const PUBG_C130_PLANE_ASSET = assetPath('assets/opt/pubg_c130_plane_cutout-120w.webp');
export const PUBG_OFFICIAL_ICE_JUMP_ASSET = assetPath(
  'assets/opt/pubg_official_ice_jump-220w.webp',
);
export const PUBG_OFFICIAL_AKM_CHARGE_ASSET = assetPath(
  'assets/opt/pubg_official_akm_charge-220w.webp',
);
export const PUBG_OFFICIAL_XSUIT_VOID_ASSET = assetPath(
  'assets/opt/pubg_official_xsuit_void-220w.webp',
);
export const PUBG_OFFICIAL_PHARAOH_ASSET = assetPath(
  'assets/opt/pubg_official_pharaoh_xsuit-220w.webp',
);
export const PUBG_OFFICIAL_SUBZERO_ASSET = assetPath(
  'assets/opt/pubg_official_erangel_subzero-480w.webp',
);
export const PUBG_OFFICIAL_SQUAD_ASSET = assetPath(
  'assets/opt/pubg_official_squad_battle-240w.webp',
);
export const PUBG_OFFICIAL_PLANE_SQUAD_ASSET = assetPath(
  'assets/opt/pubg_official_plane_squad-220w.webp',
);
export const PUBG_OFFICIAL_BATTLEGROUNDS_ASSET = assetPath(
  'assets/opt/pubg_official_battlegrounds-320w.webp',
);
export const PUBG_GAME_ICON_ASSET = assetPath('assets/opt/pubg_mobile_app_icon-70w.webp');
export const PUBG_ID_BADGE_ASSET = assetPath('assets/opt/pubg_id_badge_cutout-180w.webp');
export const KR_ROYALE_PASS_ASSET = assetPath('assets/opt/kr_royale_pass_cutout-220w.webp');
export const KR_DONKATSU_BUNDLE_ASSET = assetPath(
  'assets/opt/kr_donkatsu_bundle_cutout-220w.webp',
);
export const KR_UC_CRATE_ASSET = assetPath('assets/opt/kr_uc_crate_cutout-220w.webp');
export const KR_MYTHIC_CHEST_ASSET = assetPath('assets/opt/kr_mythic_chest_cutout-220w.webp');

export const RED_POWER_LOGO_ASSET = assetPath('assets/opt/red-logo-280w.webp');
export const RED_POWER_LIGHT_LOGO_ASSET = assetPath('assets/opt/red-logo-light-280w.webp');
export const PUBG_LOGO_WHITE_ASSET = assetPath('assets/opt/pubg-logo-white-120w.webp');
export const PUBG_LOGO_DARK_ASSET = assetPath('assets/opt/pubg-logo-dark-160w.webp');

export const UC_60_ASSET = assetPath('assets/opt/60uc-200w.webp');
export const UC_300_ASSET = assetPath('assets/opt/300uc-200w.webp');
export const UC_600_ASSET = assetPath('assets/opt/600uc-200w.webp');
export const UC_1800_ASSET = assetPath('assets/opt/1800uc-200w.webp');
export const UC_3850_ASSET = assetPath('assets/opt/3850uc-200w.webp');
export const UC_8100_ASSET = assetPath('assets/opt/8100uc-176w.webp');

export const GAME_ITEMS: readonly GameItem[] = [
  {
    id: 'pubg-global',
    titleAr: 'ببجي العالمية',
    subtitleEn: 'PUBG Mobile Global',
    descriptionAr: 'شحن مباشر ورسمي عبر رقم الـ ID فقط بدون كلمة مرور، بدعم كامل لجميع السيرفرات.',
    statusTextAr: 'متاح الآن · تنفيذ خلال 10–15 دقيقة',
    imageSrc: PUBG_GLOBAL_CLASSIC_ASSET,
    imageAlt: 'شخصية ببجي موبايل العالمية الكلاسيكية بخوذة ليفل 3 وسلاح AKM',
    available: true,
  },
  {
    id: 'pubg-kr',
    titleAr: 'ببجي الكورية',
    subtitleEn: 'PUBG Mobile KR',
    descriptionAr: 'شحن شدات UC وعروض وباقات ببجي الكورية الحصرية بالـ ID مباشرةً بأسعار مصرية محدثة.',
    statusTextAr: 'متاح الآن · تنفيذ خلال 10–15 دقيقة',
    imageSrc: PUBG_KR_MYTHIC_ASSET,
    imageAlt: 'شخصية ببجي موبايل الكورية',
    available: true,
  },
] as const;

export const UC_CATALOG: readonly UcPackage[] = [
  {
    id: 'uc-60',
    category: 'uc',
    ucAmount: 60,
    bonusUc: 0,
    tierLabelAr: 'باقة البداية',
    priceEgp: 55,
    originalPriceEgp: 60,
    deliveryNoteAr: 'شحن سريع لتجربة الخدمة أو استكمال رصيدك',
    imageSrc: UC_60_ASSET,
    imageAlt: 'حزمة 60 شدة ببجي موبايل UC الأصلية',
  },
  {
    id: 'uc-325',
    category: 'uc',
    ucAmount: 300,
    bonusUc: 25,
    tierLabelAr: 'الباقة الأساسية',
    priceEgp: 250,
    originalPriceEgp: 275,
    deliveryNoteAr: '300 شدة + 25 شدة هدية (الإجمالي 325 UC)',
    imageSrc: UC_300_ASSET,
    imageAlt: 'حزمة 325 شدة ببجي موبايل UC الأصلية',
  },
  {
    id: 'uc-660',
    category: 'uc',
    ucAmount: 600,
    bonusUc: 60,
    tierLabelAr: 'الأكثر مبيعاً في مصر',
    priceEgp: 495,
    originalPriceEgp: 545,
    promoBadgeAr: 'الأكثر طلباً',
    deliveryNoteAr: '600 شدة + 60 شدة هدية (الإجمالي 660 UC)',
    imageSrc: UC_600_ASSET,
    imageAlt: 'حزمة 660 شدة ببجي موبايل UC الأصلية',
  },
  {
    id: 'uc-1800',
    category: 'uc',
    ucAmount: 1500,
    bonusUc: 300,
    tierLabelAr: 'باقة VIP الذهبية',
    priceEgp: 1225,
    originalPriceEgp: 1360,
    isVip: true,
    deliveryNoteAr: '1,500 شدة + 300 شدة هدية (الإجمالي 1,800 UC)',
    imageSrc: UC_1800_ASSET,
    imageAlt: 'حزمة 1800 شدة VIP ببجي موبايل UC الأصلية',
  },
  {
    id: 'uc-3850',
    category: 'uc',
    ucAmount: 3000,
    bonusUc: 850,
    tierLabelAr: 'باقة VIP المحترفين',
    priceEgp: 2450,
    originalPriceEgp: 2720,
    isVip: true,
    deliveryNoteAr: '3,000 شدة + 850 شدة هدية (الإجمالي 3,850 UC)',
    imageSrc: UC_3850_ASSET,
    imageAlt: 'حزمة 3850 شدة VIP ببجي موبايل UC الأصلية',
  },
  {
    id: 'uc-8100',
    category: 'uc',
    ucAmount: 6000,
    bonusUc: 2100,
    tierLabelAr: 'صندوق الأسطورة VIP',
    priceEgp: 4900,
    originalPriceEgp: 5400,
    promoBadgeAr: 'أقوى توفير',
    isVip: true,
    deliveryNoteAr: '6,000 شدة + 2,100 شدة هدية (الإجمالي 8,100 UC)',
    imageSrc: UC_8100_ASSET,
    imageAlt: 'حزمة 8100 شدة VIP ببجي موبايل UC الأصلية',
  },
  {
    id: 'rp-360',
    category: 'royale',
    ucAmount: 360,
    bonusUc: 25,
    tierLabelAr: 'رويال باس A-Series',
    priceEgp: 270,
    deliveryNoteAr: 'تفعيل مباشر للموسم من المستوى 1 حتى 50',
    imageSrc: UC_300_ASSET,
    imageAlt: 'باقة رويال باس 360 شدة ببجي موبايل',
  },
  {
    id: 'rp-960',
    category: 'royale',
    ucAmount: 960,
    bonusUc: 90,
    tierLabelAr: 'إليت باس بلس',
    priceEgp: 695,
    promoBadgeAr: 'الأفضل للموسم',
    deliveryNoteAr: 'فتح مباشر لـ 25 مستوى + مكافآت الإليت بلس',
    imageSrc: UC_600_ASSET,
    imageAlt: 'باقة إليت باس بلس 960 شدة ببجي موبايل',
  },
  {
    id: 'rp-1920',
    category: 'royale',
    ucAmount: 1920,
    bonusUc: 220,
    tierLabelAr: 'حزمة الموسم VIP',
    priceEgp: 1380,
    isVip: true,
    deliveryNoteAr: 'رويال باس بلس + رصيد شدات إضافي للموسم كامل',
    imageSrc: UC_1800_ASSET,
    imageAlt: 'حزمة الموسم VIP 1920 شدة ببجي موبايل',
  },
  {
    id: 'prime-1m',
    category: 'prime',
    ucAmount: 150,
    bonusUc: 0,
    tierLabelAr: 'اشتراك Prime — شهر واحد',
    priceEgp: 55,
    deliveryNoteAr: '5 UC يومياً + شراء عناصر بالـ BP لمدة 30 يوماً',
    imageSrc: UC_60_ASSET,
    imageAlt: 'اشتراك ببجي موبايل Prime شهر واحد',
  },
  {
    id: 'prime-3m',
    category: 'prime',
    ucAmount: 450,
    bonusUc: 0,
    tierLabelAr: 'اشتراك Prime — 3 شهور',
    priceEgp: 155,
    deliveryNoteAr: 'تجديد 90 يوماً مع نقاط RP ومكافآت يومية',
    imageSrc: UC_300_ASSET,
    imageAlt: 'اشتراك ببجي موبايل Prime ثلاثة شهور',
  },
  {
    id: 'prime-6m',
    category: 'prime',
    ucAmount: 900,
    bonusUc: 0,
    tierLabelAr: 'اشتراك Prime — 6 شهور',
    priceEgp: 295,
    deliveryNoteAr: 'نصف سنة كاملة من مزايا Prime اليومية',
    imageSrc: UC_600_ASSET,
    imageAlt: 'اشتراك ببجي موبايل Prime ستة شهور',
  },
  {
    id: 'prime-plus-1m',
    category: 'prime_plus',
    ucAmount: 660,
    bonusUc: 300,
    tierLabelAr: 'اشتراك Prime Plus — شهر واحد',
    priceEgp: 485,
    isVip: true,
    deliveryNoteAr: '300 UC فورية + 20 UC يومياً + خصم صناديق وبطاقة غرفة',
    imageSrc: UC_600_ASSET,
    imageAlt: 'اشتراك ببجي موبايل Prime Plus شهر واحد',
  },
  {
    id: 'prime-plus-3m',
    category: 'prime_plus',
    ucAmount: 1980,
    bonusUc: 600,
    tierLabelAr: 'اشتراك Prime Plus — 3 شهور',
    priceEgp: 1390,
    isVip: true,
    deliveryNoteAr: 'مكافآت Prime Plus الفورية واليومية لمدة 90 يوماً',
    imageSrc: UC_1800_ASSET,
    imageAlt: 'اشتراك ببجي موبايل Prime Plus ثلاثة شهور',
  },
  {
    id: 'prime-plus-6m',
    category: 'prime_plus',
    ucAmount: 3960,
    bonusUc: 1200,
    tierLabelAr: 'اشتراك Prime Plus — 6 شهور',
    priceEgp: 2690,
    isVip: true,
    deliveryNoteAr: 'باقة النخبة نصف السنوية لأقوى قيمة شدات ومزايا',
    imageSrc: UC_3850_ASSET,
    imageAlt: 'اشتراك ببجي موبايل Prime Plus ستة شهور',
  },
  {
    id: 'wow-starter',
    category: 'wow',
    ucAmount: 120,
    bonusUc: 15,
    tierLabelAr: 'باقة WOW البداية',
    priceEgp: 95,
    deliveryNoteAr: 'مثالية لتجارب خرائط WOW وصناديق الفعاليات السريعة',
    imageSrc: UC_60_ASSET,
    imageAlt: 'باقة WOW البداية 120 شدة ببجي موبايل',
  },
  {
    id: 'wow-creator',
    category: 'wow',
    ucAmount: 420,
    bonusUc: 45,
    tierLabelAr: 'باقة WOW الإبداعية',
    priceEgp: 310,
    deliveryNoteAr: 'رصيد شدات مخصص لمكافآت وبطاقات مود WOW',
    imageSrc: UC_300_ASSET,
    imageAlt: 'باقة WOW الإبداعية 420 شدة ببجي موبايل',
  },
  {
    id: 'wow-elite',
    category: 'wow',
    ucAmount: 1200,
    bonusUc: 150,
    tierLabelAr: 'صندوق WOW النخبة',
    priceEgp: 860,
    isVip: true,
    deliveryNoteAr: 'أكبر حزمة فعاليات WOW مع 150 شدة إضافية',
    imageSrc: UC_1800_ASSET,
    imageAlt: 'صندوق WOW النخبة 1200 شدة ببجي موبايل',
  },
] as const;

export const UC_KR_CATALOG: readonly UcPackage[] = [
  {
    id: 'kr-uc-60',
    category: 'uc',
    ucAmount: 60,
    bonusUc: 0,
    tierLabelAr: 'باقة البداية KR',
    priceEgp: 60,
    originalPriceEgp: 65,
    deliveryNoteAr: 'شحن مباشر لنسخة ببجي الكورية (₩1,300)',
    imageSrc: UC_60_ASSET,
    imageAlt: 'حزمة 60 شدة ببجي الكورية UC',
  },
  {
    id: 'kr-uc-195',
    category: 'uc',
    ucAmount: 180,
    bonusUc: 15,
    tierLabelAr: 'الباقة الأساسية KR',
    priceEgp: 155,
    originalPriceEgp: 165,
    deliveryNoteAr: '180 شدة + 15 شدة إضافية (₩4,000)',
    imageSrc: UC_300_ASSET,
    imageAlt: 'حزمة 195 شدة ببجي الكورية UC',
  },
  {
    id: 'kr-uc-680',
    category: 'uc',
    ucAmount: 600,
    bonusUc: 80,
    tierLabelAr: 'الأكثر مبيعاً — كورية',
    priceEgp: 499,
    originalPriceEgp: 525,
    promoBadgeAr: 'الأكثر طلباً',
    deliveryNoteAr: '600 شدة + 80 شدة هدية للنسخة الكورية (₩13,000)',
    imageSrc: UC_600_ASSET,
    imageAlt: 'حزمة 680 شدة ببجي الكورية UC',
  },
  {
    id: 'kr-uc-1850',
    category: 'uc',
    ucAmount: 1500,
    bonusUc: 350,
    tierLabelAr: 'باقة VIP الذهبية KR',
    priceEgp: 1225,
    originalPriceEgp: 1300,
    isVip: true,
    deliveryNoteAr: '1,500 شدة + 350 شدة هدية (₩33,000)',
    imageSrc: UC_1800_ASSET,
    imageAlt: 'حزمة 1850 شدة ببجي الكورية UC',
  },
  {
    id: 'kr-uc-3950',
    category: 'uc',
    ucAmount: 2950,
    bonusUc: 1000,
    tierLabelAr: 'باقة المحترفين KR',
    priceEgp: 2399,
    originalPriceEgp: 2550,
    isVip: true,
    deliveryNoteAr: '2,950 شدة + 1,000 شدة هدية (₩66,000)',
    imageSrc: UC_3850_ASSET,
    imageAlt: 'حزمة 3950 شدة ببجي الكورية UC',
  },
  {
    id: 'kr-uc-8300',
    category: 'uc',
    ucAmount: 5900,
    bonusUc: 2400,
    tierLabelAr: 'صندوق الأسطورة KR',
    priceEgp: 4750,
    originalPriceEgp: 5050,
    promoBadgeAr: 'أقوى توفير',
    isVip: true,
    deliveryNoteAr: '5,900 شدة + 2,400 شدة هدية وأولوية شحن (₩130,000)',
    imageSrc: UC_8100_ASSET,
    imageAlt: 'حزمة 8300 شدة ببجي الكورية UC',
  },
  {
    id: 'kr-offer-90',
    category: 'kr_offers',
    ucAmount: 90,
    bonusUc: 80,
    tierLabelAr: 'عرض 90 + 80 هدية وميداليات',
    priceEgp: 115,
    promoBadgeAr: 'عرض الكورية',
    deliveryNoteAr: '90 شدة + 80 هدية مع ميداليات دونكاتسو وجواهر',
    imageSrc: KR_DONKATSU_BUNDLE_ASSET,
    imageAlt: 'عرض 90 + 80 شدة وميداليات دونكاتسو لببجي الكورية',
  },
  {
    id: 'kr-pkg-starter',
    category: 'kr_offers',
    ucAmount: 180,
    bonusUc: 60,
    tierLabelAr: 'UC Package — باقة البداية',
    priceEgp: 225,
    deliveryNoteAr: '180 شدة + 60 هدية + ميداليات وماتيريال',
    imageSrc: KR_UC_CRATE_ASSET,
    imageAlt: 'باقة UC Package البداية لببجي الكورية',
  },
  {
    id: 'kr-pkg-royale',
    category: 'kr_offers',
    ucAmount: 360,
    bonusUc: 90,
    tierLabelAr: 'الرويال باس الكورية (RP)',
    priceEgp: 450,
    promoBadgeAr: 'الرويال الكورية',
    deliveryNoteAr: 'تفعيل رويال باس الكورية + 90 شدة هدية',
    imageSrc: KR_ROYALE_PASS_ASSET,
    imageAlt: 'الرويال باس الكورية PUBG Mobile KR',
  },
  {
    id: 'kr-pkg-growth',
    category: 'kr_offers',
    ucAmount: 600,
    bonusUc: 180,
    tierLabelAr: 'UC Package — باقة التطوير',
    priceEgp: 765,
    deliveryNoteAr: '600 شدة + 180 هدية + ميداليات دونكاتسو وماتيريال',
    imageSrc: KR_UC_CRATE_ASSET,
    imageAlt: 'باقة UC Package التطوير لببجي الكورية',
  },
  {
    id: 'kr-pkg-vip',
    category: 'kr_offers',
    ucAmount: 1500,
    bonusUc: 500,
    tierLabelAr: 'Super UC Bundle KR',
    priceEgp: 1820,
    isVip: true,
    deliveryNoteAr: '1,500 شدة + 500 هدية + مكافآت موسمية كورية',
    imageSrc: KR_MYTHIC_CHEST_ASSET,
    imageAlt: 'باقة Super UC لببجي الكورية',
  },
  {
    id: 'kr-pkg-mythic',
    category: 'kr_offers',
    ucAmount: 3000,
    bonusUc: 1200,
    tierLabelAr: 'صندوق الميثيك الكورية',
    priceEgp: 3650,
    isVip: true,
    deliveryNoteAr: '3,000 شدة + 1,200 هدية + مكافآت وصناديق كورية',
    imageSrc: KR_MYTHIC_CHEST_ASSET,
    imageAlt: 'صندوق الميثيك الكورية 3000 شدة',
  },
] as const;

export interface HeroCharacterItem {
  id: string;
  labelAr: string;
  src: string;
  enabled: boolean;
}

export interface PackageOverride {
  priceEgp?: number;
  originalPriceEgp?: number;
  bonusUc?: number;
  tierLabelAr?: string;
  promoBadgeAr?: string;
  deliveryNoteAr?: string;
  imageSrc?: string;
  hidden?: boolean;
}

export interface CustomPackageItem extends UcPackage {
  gameId: 'pubg-global' | 'pubg-kr';
}

export interface SiteContentConfig {
  heroTitleLine1: string;
  heroTitleLine2: string;
  heroSubtitle: string;
  stepsEyebrow: string;
  stepsTitle: string;
  stepsSubtitle: string;
  marqueeItems: string[];
  heroPrimaryCtaLabel: string;
  heroTrackCtaLabel: string;
  heroTrustLine: string;
  announcementEnabled: boolean;
  announcementText: string;
  heroCharacters: HeroCharacterItem[];
  siteImages: {
    heroBackdrop: string;
    globalGameCard: string;
    krGameCard: string;
    step1Visual: string;
    gameIcon: string;
  };
  packageOverrides: Record<string, PackageOverride>;
  customPackages?: CustomPackageItem[];
}

export const DEFAULT_HERO_CHARACTERS: readonly HeroCharacterItem[] = [
  {
    id: 'hero-global-lvl3',
    labelAr: 'ببجي العالمية — خوذة المستوى 3',
    src: PUBG_GLOBAL_HELMET_ASSET,
    enabled: true,
  },
  {
    id: 'hero-kr-mythic',
    labelAr: 'ببجي الكورية — الأسطورة الميثيك',
    src: PUBG_KR_MYTHIC_ASSET,
    enabled: true,
  },
  {
    id: 'hero-global-classic',
    labelAr: 'ببجي العالمية — الكلاسيك',
    src: PUBG_GLOBAL_CLASSIC_ASSET,
    enabled: true,
  },
  {
    id: 'official-battlegrounds',
    labelAr: 'ببجي باتل جراوندز — الخوذة الكلاسيكية',
    src: PUBG_OFFICIAL_BATTLEGROUNDS_ASSET,
    enabled: true,
  },
  {
    id: 'official-pharaoh',
    labelAr: 'بدلة الفرعون الذهبي X-Suit الرسمية',
    src: PUBG_OFFICIAL_PHARAOH_ASSET,
    enabled: true,
  },
  {
    id: 'official-xsuit-void',
    labelAr: 'بدلة X-Suit المظلمة الرسمية',
    src: PUBG_OFFICIAL_XSUIT_VOID_ASSET,
    enabled: true,
  },
  {
    id: 'official-ice-jump',
    labelAr: 'ببجي الوضع الثلجي (Ice Jump)',
    src: PUBG_OFFICIAL_ICE_JUMP_ASSET,
    enabled: true,
  },
  {
    id: 'official-akm-charge',
    labelAr: 'هجوم ببجي الكلاسيكي AKM',
    src: PUBG_OFFICIAL_AKM_CHARGE_ASSET,
    enabled: true,
  },
  {
    id: 'official-plane-squad',
    labelAr: 'طيارة ببجي والاسكواد الرسمي',
    src: PUBG_OFFICIAL_PLANE_SQUAD_ASSET,
    enabled: true,
  },
  {
    id: 'official-subzero',
    labelAr: 'إرانجل ساب زيرو — الوضع الثلجي',
    src: PUBG_OFFICIAL_SUBZERO_ASSET,
    enabled: true,
  },
  {
    id: 'official-squad-battle',
    labelAr: 'سكواد ببجي الرسمي',
    src: PUBG_OFFICIAL_SQUAD_ASSET,
    enabled: true,
  },
];

export const DEFAULT_MARQUEE_ITEMS: readonly string[] = [
  'أقوى عروض وباقات شدات ببجي في مصر',
  'PUBG GLOBAL & KR',
  '600 + 60 شدة هدية (660 UC) · الأكثر طلباً',
  'شحن فوري خلال 10–15 دقيقة',
  'عروض الكورية · 90 + 80 هدية وميداليات',
  'بالـ ID فقط · بدون كلمة مرور',
  'إنستا باي بدون عمولة (0 ج.م)',
  'متابعة لحظية للطلب بدون تسجيل',
];

export const DEFAULT_SITE_CONTENT: SiteContentConfig = {
  heroTitleLine1: 'اشحن شدات ببجي موبايل',
  heroTitleLine2: 'بأمان تام وبسعر مصر الرسمي',
  heroSubtitle:
    'شحن مباشر لببجي العالمية والكورية بمعرف اللاعب فقط، مع تتبع فوري لكل طلب ودعم مباشر عبر واتساب.',
  stepsEyebrow: 'كيف يعمل الشحن',
  stepsTitle: '3 خطوات بسيطة وتوصلك الشدات',
  stepsSubtitle: 'شحن مباشر عبر معرف اللاعب فقط بمتابعة لحظية من البداية حتى الاستلام',
  marqueeItems: [...DEFAULT_MARQUEE_ITEMS],
  heroPrimaryCtaLabel: 'اشحن الآن',
  heroTrackCtaLabel: 'متابعة طلب',
  heroTrustLine: 'تسليم 10–15 دقيقة · بدون كلمة مرور · إنستا باي والمحافظ المصرية',
  announcementEnabled: false,
  announcementText: '',
  heroCharacters: DEFAULT_HERO_CHARACTERS.map((c) => ({ ...c })),
  siteImages: {
    heroBackdrop: PUBG_OFFICIAL_SUBZERO_ASSET,
    globalGameCard: PUBG_GLOBAL_CLASSIC_ASSET,
    krGameCard: PUBG_KR_MYTHIC_ASSET,
    step1Visual: PUBG_ID_BADGE_ASSET,
    gameIcon: PUBG_GAME_ICON_ASSET,
  },
  packageOverrides: {},
  customPackages: [],
};

const SITE_CMS_STORAGE_KEY = 'red_power_site_cms_v8';
const HERO_CORE_RESTORED_KEY = 'red_power_hero_core_restored_v1';

export function isLegacySeoHeroOverride(
  content: Pick<SiteContentConfig, 'heroTitleLine1' | 'heroTitleLine2'>,
): boolean {
  return (
    content.heroTitleLine1.trim() === 'شحن شدات ببجي موبايل مصر بالـ ID' &&
    content.heroTitleLine2.trim() === 'إنستا باي 0 عمولة وفودافون كاش'
  );
}

export function restoreOriginalHeroIfSeoOverride(
  config: SiteContentConfig,
): { config: SiteContentConfig; restored: boolean } {
  if (!isLegacySeoHeroOverride(config)) {
    return { config, restored: false };
  }
  return {
    config: {
      ...config,
      heroTitleLine1: DEFAULT_SITE_CONTENT.heroTitleLine1,
      heroTitleLine2: DEFAULT_SITE_CONTENT.heroTitleLine2,
      heroSubtitle: DEFAULT_SITE_CONTENT.heroSubtitle,
    },
    restored: true,
  };
}

function isSafeImageSrc(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 550000) return false;
  if (
    trimmed.startsWith(`${assetBasePath}src/assets/`) ||
    trimmed.startsWith(`${assetBasePath}assets/`) ||
    trimmed.startsWith('/src/assets/') ||
    trimmed.startsWith('/assets/')
  ) {
    return true;
  }
  if (/^https:\/\/[^\s"'<>]+$/i.test(trimmed)) return true;
  if (/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(trimmed)) return true;
  return false;
}

export function loadSiteContentConfig(): SiteContentConfig {
  if (typeof window === 'undefined') {
    return {
      ...DEFAULT_SITE_CONTENT,
      marqueeItems: [...DEFAULT_SITE_CONTENT.marqueeItems],
      heroCharacters: DEFAULT_SITE_CONTENT.heroCharacters.map((c) => ({ ...c })),
      siteImages: { ...DEFAULT_SITE_CONTENT.siteImages },
      packageOverrides: {},
    };
  }
  try {
    const raw = window.localStorage.getItem(SITE_CMS_STORAGE_KEY);
    if (!raw) return loadSiteContentConfigFromDefaults();
    const parsed = JSON.parse(raw) as Partial<SiteContentConfig>;
    const chars =
      Array.isArray(parsed.heroCharacters) && parsed.heroCharacters.length > 0
        ? parsed.heroCharacters
            .filter((c): c is HeroCharacterItem => Boolean(c && typeof c.id === 'string' && isSafeImageSrc(c.src)))
            .map((c) => ({
              id: c.id,
              labelAr: String(c.labelAr || 'شخصية ببجي').slice(0, 60),
              src: c.src,
              enabled: Boolean(c.enabled),
            }))
        : DEFAULT_HERO_CHARACTERS.map((c) => ({ ...c }));

    try {
      if (!window.localStorage.getItem(HERO_CORE_RESTORED_KEY)) {
        const missing = DEFAULT_HERO_CHARACTERS.slice(0, 3)
          .filter((core) => !chars.some((c) => c.id === core.id))
          .map((c) => ({ ...c }));
        chars.unshift(...missing);
        window.localStorage.setItem(HERO_CORE_RESTORED_KEY, '1');
      }
    } catch {
      // ignore storage errors
    }

    const hydrated: SiteContentConfig = {
      heroTitleLine1:
        typeof parsed.heroTitleLine1 === 'string' && parsed.heroTitleLine1.trim()
          ? parsed.heroTitleLine1.slice(0, 80)
          : DEFAULT_SITE_CONTENT.heroTitleLine1,
      heroTitleLine2:
        typeof parsed.heroTitleLine2 === 'string' && parsed.heroTitleLine2.trim()
          ? parsed.heroTitleLine2.slice(0, 80)
          : DEFAULT_SITE_CONTENT.heroTitleLine2,
      heroSubtitle:
        typeof parsed.heroSubtitle === 'string' && parsed.heroSubtitle.trim()
          ? parsed.heroSubtitle.slice(0, 240)
          : DEFAULT_SITE_CONTENT.heroSubtitle,
      stepsEyebrow:
        typeof parsed.stepsEyebrow === 'string' && parsed.stepsEyebrow.trim()
          ? parsed.stepsEyebrow.slice(0, 50)
          : DEFAULT_SITE_CONTENT.stepsEyebrow,
      stepsTitle:
        typeof parsed.stepsTitle === 'string' && parsed.stepsTitle.trim()
          ? parsed.stepsTitle.slice(0, 80)
          : DEFAULT_SITE_CONTENT.stepsTitle,
      stepsSubtitle:
        typeof parsed.stepsSubtitle === 'string' && parsed.stepsSubtitle.trim()
          ? parsed.stepsSubtitle.slice(0, 180)
          : DEFAULT_SITE_CONTENT.stepsSubtitle,
      marqueeItems:
        Array.isArray(parsed.marqueeItems) && parsed.marqueeItems.length > 0
          ? parsed.marqueeItems.map((s) => String(s).trim().slice(0, 80)).filter(Boolean)
          : [...DEFAULT_MARQUEE_ITEMS],
      heroPrimaryCtaLabel:
        typeof parsed.heroPrimaryCtaLabel === 'string' && parsed.heroPrimaryCtaLabel.trim()
          ? parsed.heroPrimaryCtaLabel.slice(0, 30)
          : DEFAULT_SITE_CONTENT.heroPrimaryCtaLabel,
      heroTrackCtaLabel:
        typeof parsed.heroTrackCtaLabel === 'string' && parsed.heroTrackCtaLabel.trim()
          ? parsed.heroTrackCtaLabel.slice(0, 30)
          : DEFAULT_SITE_CONTENT.heroTrackCtaLabel,
      heroTrustLine:
        typeof parsed.heroTrustLine === 'string' && parsed.heroTrustLine.trim()
          ? parsed.heroTrustLine.slice(0, 140)
          : DEFAULT_SITE_CONTENT.heroTrustLine,
      announcementEnabled: Boolean(parsed.announcementEnabled),
      announcementText:
        typeof parsed.announcementText === 'string' ? parsed.announcementText.slice(0, 160) : '',
      heroCharacters: chars.length > 0 ? chars : DEFAULT_HERO_CHARACTERS.map((c) => ({ ...c })),
      siteImages: {
        heroBackdrop: isSafeImageSrc(parsed.siteImages?.heroBackdrop)
          ? parsed.siteImages!.heroBackdrop
          : DEFAULT_SITE_CONTENT.siteImages.heroBackdrop,
        globalGameCard: isSafeImageSrc(parsed.siteImages?.globalGameCard)
          ? parsed.siteImages!.globalGameCard
          : DEFAULT_SITE_CONTENT.siteImages.globalGameCard,
        krGameCard: isSafeImageSrc(parsed.siteImages?.krGameCard)
          ? parsed.siteImages!.krGameCard
          : DEFAULT_SITE_CONTENT.siteImages.krGameCard,
        step1Visual: isSafeImageSrc(parsed.siteImages?.step1Visual)
          ? parsed.siteImages!.step1Visual
          : DEFAULT_SITE_CONTENT.siteImages.step1Visual,
        gameIcon: isSafeImageSrc(parsed.siteImages?.gameIcon)
          ? parsed.siteImages!.gameIcon
          : DEFAULT_SITE_CONTENT.siteImages.gameIcon,
      },
      packageOverrides:
        parsed.packageOverrides && typeof parsed.packageOverrides === 'object'
          ? parsed.packageOverrides
          : {},
      customPackages: Array.isArray(parsed.customPackages)
        ? parsed.customPackages.filter(
            (p): p is CustomPackageItem =>
              Boolean(p && typeof p.id === 'string' && typeof p.priceEgp === 'number' && isSafeImageSrc(p.imageSrc)),
          )
        : [],
    };
    const { config: normalized, restored } = restoreOriginalHeroIfSeoOverride(hydrated);
    if (restored) {
      saveSiteContentConfig(normalized);
    }
    return normalized;
  } catch {
    return loadSiteContentConfigFromDefaults();
  }
}

export function loadSiteContentConfigFromDefaults(): SiteContentConfig {
  return {
    ...DEFAULT_SITE_CONTENT,
    marqueeItems: [...DEFAULT_SITE_CONTENT.marqueeItems],
    heroCharacters: DEFAULT_HERO_CHARACTERS.map((c) => ({ ...c })),
    siteImages: { ...DEFAULT_SITE_CONTENT.siteImages },
    packageOverrides: {},
    customPackages: [],
  };
}

export function saveSiteContentConfig(config: SiteContentConfig): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SITE_CMS_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota errors
  }
}

export function applyCatalogOverrides(
  baseCatalog: readonly UcPackage[],
  overrides?: Record<string, PackageOverride>,
): UcPackage[] {
  if (!overrides) return [...baseCatalog];
  return baseCatalog
    .filter((pkg) => !overrides[pkg.id]?.hidden)
    .map((pkg) => {
      const ov = overrides[pkg.id];
      if (!ov) return pkg;
      const nextPrice =
        typeof ov.priceEgp === 'number' && Number.isFinite(ov.priceEgp) && ov.priceEgp >= 10
          ? Math.round(ov.priceEgp)
          : pkg.priceEgp;
      const nextOrig =
        typeof ov.originalPriceEgp === 'number' &&
        Number.isFinite(ov.originalPriceEgp) &&
        ov.originalPriceEgp > nextPrice
          ? Math.round(ov.originalPriceEgp)
          : ov.originalPriceEgp === 0
            ? undefined
            : pkg.originalPriceEgp;
      return {
        ...pkg,
        priceEgp: nextPrice,
        originalPriceEgp: nextOrig,
        bonusUc:
          typeof ov.bonusUc === 'number' && Number.isFinite(ov.bonusUc) && ov.bonusUc >= 0
            ? Math.round(ov.bonusUc)
            : pkg.bonusUc,
        tierLabelAr:
          typeof ov.tierLabelAr === 'string' && ov.tierLabelAr.trim().length > 0
            ? ov.tierLabelAr.trim().slice(0, 64)
            : pkg.tierLabelAr,
        promoBadgeAr:
          typeof ov.promoBadgeAr === 'string'
            ? ov.promoBadgeAr.trim().slice(0, 40) || undefined
            : pkg.promoBadgeAr,
        deliveryNoteAr:
          typeof ov.deliveryNoteAr === 'string' && ov.deliveryNoteAr.trim().length > 0
            ? ov.deliveryNoteAr.trim().slice(0, 80)
            : pkg.deliveryNoteAr,
        imageSrc:
          typeof ov.imageSrc === 'string' && isSafeImageSrc(ov.imageSrc)
            ? ov.imageSrc
            : pkg.imageSrc,
      };
    });
}

export function getCatalogForGame(
  gameId: 'pubg-global' | 'pubg-kr',
  overrides?: Record<string, PackageOverride>,
  customPackages?: readonly CustomPackageItem[],
): readonly UcPackage[] {
  const base = gameId === 'pubg-kr' ? UC_KR_CATALOG : UC_CATALOG;
  const extras = (customPackages ?? []).filter((p) => p.gameId === gameId);
  if (!overrides && extras.length === 0) return base;
  const combined = [...base, ...extras];
  return overrides ? applyCatalogOverrides(combined, overrides) : combined;
}

export const STORE_COUPONS: readonly CouponOffer[] = [
  {
    code: 'RP10',
    titleAr: 'خصم 10 ج.م على شحن الشدات',
    discountEgp: 10,
    minOrderEgp: 240,
    descriptionAr: 'ساري على باقات 325 UC فأكثر لجميع عملاء Red Power.',
    active: true,
    unlockCondition: 'all',
  },
  {
    code: 'PRIME5',
    titleAr: 'خصم 5 ج.م للعملاء العائدين',
    discountEgp: 5,
    minOrderEgp: 50,
    descriptionAr: 'يُفتح تلقائياً بعد إتمام أول عملية شحن ناجحة بحسابك.',
    active: true,
    unlockCondition: 'first_order',
  },
  {
    code: 'VIP50',
    titleAr: 'خصم 50 ج.م لعملاء النخبة VIP',
    discountEgp: 50,
    minOrderEgp: 1200,
    descriptionAr: 'يُفتح تلقائياً عند وصول إجمالي شحناتك المكتملة إلى 1,000 ج.م.',
    active: true,
    unlockCondition: 'vip_1000',
  },
] as const;

export function getCouponConditionLabelAr(
  condition: CouponUnlockCondition,
  targetValue?: number,
): string {
  switch (condition) {
    case 'first_order':
      return 'يُفتح بعد أول طلب شحن مكتمل';
    case 'vip_1000':
      return 'يُفتح عند شحن 1,000 ج.م فأكثر';
    case 'orders_count': {
      const n = Math.max(1, Math.round(targetValue ?? 3));
      return n === 1
        ? 'يُفتح بعد أول طلب شحن مكتمل'
        : `يُفتح بعد ${n} عمليات شحن مكتملة`;
    }
    case 'spend_amount': {
      const amt = Math.max(50, Math.round(targetValue ?? 1000));
      return `يُفتح عند شحن ${formatEgp(amt)} فأكثر`;
    }
    default:
      return 'متاح لجميع العملاء فوراً';
  }
}

export function evaluateCouponEligibility(
  coupon: CouponOffer,
  orders: readonly StoreOrder[],
): { unlocked: boolean; reasonAr: string | null; progressPct: number } {
  const completedOrders = orders.filter((o) => o.status === 'completed');
  const completedSpentEgp = completedOrders.reduce((sum, o) => sum + o.totalEgp, 0);

  if (coupon.unlockCondition === 'all') {
    return { unlocked: true, reasonAr: null, progressPct: 100 };
  }
  if (coupon.unlockCondition === 'first_order' || coupon.unlockCondition === 'orders_count') {
    const needed =
      coupon.unlockCondition === 'first_order'
        ? 1
        : Math.max(1, Math.round(coupon.unlockTargetValue ?? 3));
    if (completedOrders.length >= needed) {
      return { unlocked: true, reasonAr: null, progressPct: 100 };
    }
    const left = needed - completedOrders.length;
    return {
      unlocked: false,
      reasonAr:
        needed === 1
          ? 'أكمل أول عملية شحن لفتح هذا الكوبون تلقائياً.'
          : `يتبقى ${left} عمليات شحن مكتملة لفتح هذا الكوبون تلقائياً.`,
      progressPct: Math.min(99, Math.round((completedOrders.length / needed) * 100)),
    };
  }
  const targetSpend =
    coupon.unlockCondition === 'vip_1000'
      ? 1000
      : Math.max(50, Math.round(coupon.unlockTargetValue ?? 1000));
  if (completedSpentEgp >= targetSpend) {
    return { unlocked: true, reasonAr: null, progressPct: 100 };
  }
  const remaining = Math.max(0, targetSpend - completedSpentEgp);
  return {
    unlocked: false,
    reasonAr: `يتبقى ${formatEgp(remaining)} من الشحن المكتمل لفتح هذا الكوبون.`,
    progressPct: Math.min(99, Math.round((completedSpentEgp / targetSpend) * 100)),
  };
}

export function applyCouponDiscount(
  baseEgp: number,
  rawCode: string,
  coupons: readonly CouponOffer[] = [],
  orders?: readonly StoreOrder[],
): { coupon: CouponOffer | null; discountEgp: number; errorAr: string | null } {
  const code = rawCode.trim().toUpperCase();
  if (!code) {
    return { coupon: null, discountEgp: 0, errorAr: null };
  }
  const found = coupons.find((c) => c.code.toUpperCase() === code && c.active);
  if (!found) {
    return { coupon: null, discountEgp: 0, errorAr: 'كود الكوبون غير صحيح أو غير مفعّل حالياً.' };
  }
  if (orders) {
    const elig = evaluateCouponEligibility(found, orders);
    if (!elig.unlocked) {
      return {
        coupon: null,
        discountEgp: 0,
        errorAr: elig.reasonAr ?? 'لم يتحقق شرط تفعيل هذا الكوبون بعد.',
      };
    }
  }
  if (baseEgp < found.minOrderEgp) {
    return {
      coupon: null,
      discountEgp: 0,
      errorAr: `الحد الأدنى لاستخدام ${found.code} هو ${found.minOrderEgp} ج.م.`,
    };
  }
  return { coupon: found, discountEgp: found.discountEgp, errorAr: null };
}

export const PAYMENT_PROVIDERS: readonly PaymentMethodInfo[] = [
  {
    id: 'instapay',
    providerId: 'instapay',
    nameAr: 'إنستا باي',
    shortEn: 'InstaPay',
    subtitleAr: 'تحويل بنكي لحظي',
    feeEgp: 0,
    feeLabelAr: 'بدون عمولة',
    accountLabelAr: 'عنوان إنستا باي للتحويل (IPA)',
    accountValue: 'redpower15@instapay',
    secondaryAccountLabelAr: 'أو التحويل برقم الهاتف على إنستا باي',
    secondaryAccountValue: '01002349665',
    recipientNameAr: 'Red Power Egypt Store',
    instructionsAr: 'حوّل المبلغ بالضبط إلى عنوان إنستا باي أو رقم الهاتف التالي ثم اكتب رقم المرجع وارفع الإيصال.',
  },
  {
    id: 'ewallet',
    providerId: 'vodafone',
    nameAr: 'فودافون كاش',
    shortEn: 'Vodafone Cash',
    subtitleAr: 'محفظة إلكترونية',
    feeEgp: 5,
    feeLabelAr: '+5 ج.م رسوم تحويل',
    accountLabelAr: 'رقم فودافون كاش للتحويل',
    accountValue: '01002349665',
    recipientNameAr: 'Red Power للمدفوعات',
    instructionsAr: 'حوّل الإجمالي شاملاً 5 ج.م رسوم المحفظة ثم أدخل رقم العملية وارفع صورة التأكيد.',
  },
  {
    id: 'ewallet',
    providerId: 'orange',
    nameAr: 'أورانج كاش',
    shortEn: 'Orange Cash',
    subtitleAr: 'محفظة إلكترونية',
    feeEgp: 5,
    feeLabelAr: '+5 ج.م رسوم تحويل',
    accountLabelAr: 'رقم المحفظة للتحويل',
    accountValue: '01002349665',
    recipientNameAr: 'Red Power للمدفوعات',
    instructionsAr: 'حوّل الإجمالي شاملاً 5 ج.م رسوم المحفظة ثم أرسل رقم العملية وصورة الإيصال.',
  },
  {
    id: 'ewallet',
    providerId: 'etisalat',
    nameAr: 'اتصالات كاش',
    shortEn: 'e& Cash',
    subtitleAr: 'محفظة إلكترونية',
    feeEgp: 5,
    feeLabelAr: '+5 ج.م رسوم تحويل',
    accountLabelAr: 'رقم المحفظة للتحويل',
    accountValue: '01002349665',
    recipientNameAr: 'Red Power للمدفوعات',
    instructionsAr: 'حوّل الإجمالي شاملاً 5 ج.م رسوم المحفظة ثم أدخل بيانات التحويل وصورة الرسالة.',
  },
  {
    id: 'ewallet',
    providerId: 'wepay',
    nameAr: 'WE Pay',
    shortEn: 'WE Pay',
    subtitleAr: 'محفظة إلكترونية',
    feeEgp: 5,
    feeLabelAr: '+5 ج.م رسوم تحويل',
    accountLabelAr: 'رقم المحفظة للتحويل',
    accountValue: '01002349665',
    recipientNameAr: 'Red Power للمدفوعات',
    instructionsAr: 'حوّل الإجمالي شاملاً 5 ج.م رسوم المحفظة ثم أرفق صورة التحويل ورقم العملية.',
  },
] as const;

export function getProviderFeeEgp(providerId: WalletProviderId): number {
  return providerId === 'instapay' ? 0 : 5;
}

export function calculateOrderTotals(
  baseEgp: number,
  providerId: WalletProviderId,
  discountEgp = 0,
): {
  baseEgp: number;
  discountEgp: number;
  feeEgp: number;
  finalEgp: number;
} {
  const safeBase = Math.max(0, Math.round(baseEgp));
  const safeDiscount = Math.min(safeBase, Math.max(0, Math.round(discountEgp)));
  const feeEgp = getProviderFeeEgp(providerId);
  return {
    baseEgp: safeBase,
    discountEgp: safeDiscount,
    feeEgp,
    finalEgp: Math.max(0, safeBase - safeDiscount + feeEgp),
  };
}

export const STORE_NOTIFICATIONS: readonly StoreNotification[] = [
  {
    id: 'notif-instapay',
    titleAr: 'الشحن يعمل الآن بشكل فوري',
    bodyAr: 'جميع باقات ببجي العالمية من 60 UC حتى 8,100 UC متاحة بالتنفيذ خلال 10–15 دقيقة.',
    timeAr: 'الآن',
  },
  {
    id: 'notif-wallets',
    titleAr: 'دعم إنستا باي بدون عمولة والمحافظ المصرية',
    bodyAr: 'حوّل عبر InstaPay بدون عمولة أو عبر فودافون وأورانج واتصالات وWE Pay (+5 ج.م).',
    timeAr: 'اليوم',
  },
] as const;

export const CUSTOMER_REVIEWS: readonly CustomerReview[] = [
  {
    id: 'rev-1',
    nameAr: 'كريم محمود',
    cityAr: 'القاهرة',
    packAr: '660 UC',
    deliveryMinutes: 9,
    commentAr: 'حولت بإنستا باي والشدات نزلت في 9 دقائق بالظبط.',
    rating: 5,
    verifiedDateAr: 'منذ ساعتين',
  },
  {
    id: 'rev-2',
    nameAr: 'يوسف طارق',
    cityAr: 'الإسكندرية',
    packAr: '1,800 UC VIP',
    deliveryMinutes: 12,
    commentAr: 'فودافون كاش سريع جداً والمتابعة على الطلب محترمة.',
    rating: 5,
    verifiedDateAr: 'اليوم',
  },
  {
    id: 'rev-3',
    nameAr: 'أحمد هشام',
    cityAr: 'المنصورة',
    packAr: '3,850 UC VIP',
    deliveryMinutes: 11,
    commentAr: 'شحنت بالـ ID فقط بكل أمان وتابعت الحالة من حسابي.',
    rating: 5,
    verifiedDateAr: 'أمس',
  },
] as const;

export const HOME_FAQS: readonly FaqItem[] = [
  {
    id: 'faq-1',
    questionAr: 'كم يستغرق وصول الشدات بعد إرسال التحويل؟',
    answerAr: 'بمجرد رفع صورة التحويل وإدخال رقم العملية والرقم المحوّل منه، يراجع فريق Red Power الطلب في الداش بورد ويتم شحن الشدات خلال 10 إلى 15 دقيقة.',
  },
  {
    id: 'faq-2',
    questionAr: 'هل أحتاج لمشاركة كلمة مرور حسابي في ببجي؟',
    answerAr: 'لا مطلقاً. الشحن يتم 100% بشكل آمن ورسمي عبر رقم المعرف (Player ID) فقط بعد تأكيد اسمك داخل اللعبة.',
  },
  {
    id: 'faq-3',
    questionAr: 'كيف أتابع حالة طلبي بعد إرسال إيصال الدفع؟',
    answerAr: 'يمكنك متابعة جميع طلباتك مباشرة داخل صفحة «حسابي» أو إدخال كود المتابعة مثل RP-XXXX لمعرفة هل الطلب قيد المراجعة أم تم الشحن بنجاح.',
  },
  {
    id: 'faq-4',
    questionAr: 'ما وسائل الدفع المتاحة داخل مصر؟',
    answerAr: 'نقبل التحويل عبر InstaPay وفودافون كاش وأورانج كاش واتصالات e& Cash وWE Pay بدون أي عمولات خفية.',
  },
] as const;

export const INITIAL_SAMPLE_ORDERS: readonly StoreOrder[] = [
  {
    orderNumber: 'RP-9042',
    customerName: 'أحمد سامي',
    createdAtIso: '2026-12-18T16:15:00.000Z',
    gameId: 'pubg-global',
    gameTitleAr: 'ببجي العالمية',
    playerId: '51489023112',
    playerName: 'Ahmed_EGY',
    packageId: 'uc-660',
    totalUc: 660,
    totalEgp: 480,
    itemsSummaryAr: '600 + 60 UC هدية (660 UC)',
    paymentMethod: 'instapay',
    walletProvider: 'InstaPay',
    senderAccount: 'ahmed.sami@instapay',
    transferRef: 'IPN-884120',
    receiptName: 'instapay_receipt_9042.png',
    status: 'completed',
    adminNote: 'تم الشحن بنجاح على الحساب',
    source: 'local',
  },
  {
    orderNumber: 'RP-9108',
    customerName: 'كريم علاء',
    createdAtIso: '2026-12-18T17:42:00.000Z',
    gameId: 'pubg-global',
    gameTitleAr: 'ببجي العالمية',
    playerId: '51822904115',
    playerName: 'Kareem_Pro',
    packageId: 'uc-1800',
    totalUc: 1800,
    totalEgp: 1290,
    itemsSummaryAr: '1,500 + 300 UC هدية (1,800 UC)',
    paymentMethod: 'ewallet',
    walletProvider: 'Vodafone Cash',
    senderAccount: '01024481920',
    transferRef: 'VF-559103',
    receiptName: 'vfcash_transfer_9108.jpg',
    status: 'pending_review',
    adminNote: '',
    source: 'local',
  },
] as const;

export const POLICY_DOCUMENTS: Record<PolicyKey, PolicyDocument> = {
  refund: {
    key: 'refund',
    titleAr: 'سياسة الاسترجاع والاستبدال',
    updatedAr: 'آخر تحديث: ديسمبر 2026',
    sections: [
      {
        headingAr: 'قبل تنفيذ الشحن',
        bodyAr: 'يمكنك إلغاء الطلب واسترداد المبلغ بالكامل عبر نفس وسيلة الدفع (إنستا باي أو المحفظة الإلكترونية) قبل بدء شحن الشدات على الحساب.',
      },
      {
        headingAr: 'مسؤولية رقم الـ ID',
        bodyAr: 'يظهر اسم الحساب للمراجعة قبل اختيار الشدات وتأكيد الدفع. بمجرد تحويل الشدات إلى الـ ID المؤكد لا يمكن استرجاعها لأنها عملية رقمية فورية داخل اللعبة.',
      },
      {
        headingAr: 'حالات التأخير أو الخطأ',
        bodyAr: 'في حال تعذر شحن الطلب لأي سبب تقني خلال 30 دقيقة، يتم رد كامل المبلغ فوراً دون أي خصومات.',
      },
    ],
  },
  terms: {
    key: 'terms',
    titleAr: 'الشروط والأحكام',
    updatedAr: 'آخر تحديث: ديسمبر 2026',
    sections: [
      {
        headingAr: 'طبيعة الخدمة',
        bodyAr: 'يقدم متجر Red Power خدمة شحن شدات ببجي موبايل بشكل رسمي وآمن عبر رقم المعرف (Player ID) فقط دون طلب كلمة المرور مطلقاً.',
      },
      {
        headingAr: 'تأكيد التحويل المالي',
        bodyAr: 'يجب رفع إيصال تحويل واضح مع رقم العملية والرقم المحوّل منه. أي إيصالات مكررة أو غير مطابقة يتم رفضها تلقائياً من لوحة المراجعة.',
      },
      {
        headingAr: 'مدة التنفيذ',
        bodyAr: 'يتم مراجعة الإيصال وشحن الشدات خلال 10 إلى 15 دقيقة طوال ساعات العمل اليومية داخل مصر.',
      },
    ],
  },
  privacy: {
    key: 'privacy',
    titleAr: 'سياسة الخصوصية',
    updatedAr: 'آخر تحديث: ديسمبر 2026',
    sections: [
      {
        headingAr: 'البيانات التي نجمعها',
        bodyAr: 'نحتاج فقط إلى رقم الـ ID داخل اللعبة وبيانات التحويل (الإيصال ورقم المرجع والرقم المحوّل منه) لتوثيق طلبك وتحديث حالته داخل حسابك.',
      },
      {
        headingAr: 'حماية بياناتك',
        bodyAr: 'لا نطلب كلمة مرور حسابك ولا نعرض أي بيانات شخصية في صفحة التتبع العامة ولا نشارك إيصالاتك مع أي طرف ثالث.',
      },
    ],
  },
  faq: {
    key: 'faq',
    titleAr: 'الأسئلة الشائعة',
    updatedAr: 'إجابات سريعة حول الشحن',
    sections: HOME_FAQS.map((item) => ({
      headingAr: item.questionAr,
      bodyAr: item.answerAr,
    })),
  },
};

const ORDERS_STORAGE_KEY = 'red_power_orders_v2';

const SAMPLE_PLAYER_NAMES = [
  'Ahmed_EGY',
  'Kareem_Pro',
  'Youssef_Cairo',
  'Omar_Sniper',
  'Mostafa_VIP',
  'Ziad_Alex',
] as const;

export function formatEgp(amount: number): string {
  const safe = Math.max(0, Math.round(amount));
  return `${safe.toLocaleString('en-US')} ج.م`;
}

export function formatUc(amount: number): string {
  const safe = Math.max(0, Math.round(amount));
  return safe.toLocaleString('en-US');
}

export function filterPackagesByCategory(
  category: CatalogCategory,
  packages: readonly UcPackage[] = UC_CATALOG,
): UcPackage[] {
  return packages.filter((pkg) => pkg.category === category);
}

export function sanitizePubgId(raw: string): string {
  return raw.replace(/\D/g, '').slice(0, 12);
}

export function sanitizeAccountName(raw: string): string {
  return raw.normalize('NFC').replace(/\s+/g, ' ').trim().slice(0, 32);
}

export function lookupPubgPlayer(rawId: string): {
  player: VerifiedPlayer | null;
  errorAr: string | null;
} {
  const cleaned = sanitizePubgId(rawId);
  if (cleaned.length < 8) {
    return {
      player: null,
      errorAr: 'أدخل رقم ID صحيح (من 8 إلى 12 رقماً).',
    };
  }
  const sum = cleaned.split('').reduce((acc, ch) => acc + Number(ch), 0);
  const name = SAMPLE_PLAYER_NAMES[sum % SAMPLE_PLAYER_NAMES.length];
  return {
    player: {
      playerId: cleaned,
      playerName: name,
      serverAr: 'الشرق الأوسط / أوروبا',
      helmetImageSrc: PUBG_GLOBAL_HELMET_ASSET,
      source: 'id_verified',
    },
    errorAr: null,
  };
}

const AZURE_LOOKUP_BASE =
  'https://red-power-lookup.ashybeach-0d13aea3.spaincentral.azurecontainerapps.io';

export function warmMidasbuySession(
  gameId: 'pubg-global' | 'pubg-kr' = 'pubg-global',
): void {
  if (typeof window === 'undefined' || gameId !== 'pubg-global') return;
  fetch(`${AZURE_LOOKUP_BASE}/api/pubg/warm`, { method: 'POST' }).catch(() => {
    // Non-blocking background warm-up
  });
}

export async function fetchLivePubgPlayer(
  rawId: string,
  gameId: 'pubg-global' | 'pubg-kr' = 'pubg-global',
): Promise<{
  player: VerifiedPlayer | null;
  errorAr: string | null;
  notFound?: boolean;
}> {
  if (gameId !== 'pubg-global') {
    return {
      player: null,
      errorAr: 'التحقق التلقائي متاح للنسخة العالمية فقط.',
    };
  }

  const cleaned = sanitizePubgId(rawId);
  if (cleaned.length < 8) {
    return {
      player: null,
      errorAr: 'أدخل رقم ID صحيح (من 8 إلى 12 رقماً).',
    };
  }

  try {
    const res = await fetch(
      `${AZURE_LOOKUP_BASE}/api/pubg/lookup?id=${encodeURIComponent(cleaned)}&game=pubg-global`,
      {
        headers: { Accept: 'application/json' },
      },
    );
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      playerId?: string;
      playerName?: string;
      serverAr?: string;
      source?: 'midasbuy' | 'id_verified';
      notFound?: boolean;
      errorAr?: string;
    } | null;

    if (res.ok && data?.ok && data.playerId && data.playerName) {
      return {
        player: {
          playerId: data.playerId,
          playerName: data.playerName,
          serverAr: data.serverAr || 'ببجي العالمية · Global',
          helmetImageSrc: PUBG_GAME_ICON_ASSET,
          source: data.source ?? 'midasbuy',
        },
        errorAr: null,
      };
    }

    if (data?.errorAr) {
      return {
        player: null,
        errorAr: data.errorAr,
        notFound: Boolean(data.notFound),
      };
    }
  } catch {
    // Network unreachable
  }

  return {
    player: null,
    errorAr: 'تعذر الاتصال بخادم التحقق حالياً — تأكد من الاتصال وحاول مجدداً.',
  };
}

export function validateTransferProof(input: {
  senderAccount: string;
  transferRef: string;
  receiptName: string;
}): string | null {
  if (input.senderAccount.trim().length < 4) {
    return 'أدخل الرقم أو الحساب الذي قمت بالتحويل منه.';
  }
  if (input.transferRef.trim().length < 3) {
    return 'أدخل رقم التحويل أو المرجع الموجود في رسالة التأكيد.';
  }
  if (!input.receiptName.trim()) {
    return 'يرجى رفع صورة إيصال التحويل أولاً لتأكيد الطلب.';
  }
  return null;
}

export function getOrderStatusMeta(status: OrderStatus): {
  labelAr: string;
  detailAr: string;
  toneClass: string;
} {
  switch (status) {
    case 'completed':
      return {
        labelAr: 'تم الشحن بنجاح',
        detailAr: 'وصلت الشدات إلى حسابك في ببجي موبايل',
        toneClass: 'text-[#14171F] bg-[#EEF1F5] border-[#14171F]/16',
      };
    case 'processing':
      return {
        labelAr: 'جاري تنفيذ الشحن الآن',
        detailAr: 'تم تأكيد التحويل وجاري تحويل الشدات إلى الـ ID',
        toneClass: 'text-[#8A6116] bg-[#FFFBF2] border-[#B8862B]/30',
      };
    case 'rejected':
      return {
        labelAr: 'مرفوض — يرجى المراجعة',
        detailAr: 'بيانات التحويل غير مطابقة أو غير مكتملة',
        toneClass: 'text-[#B91C1C] bg-[#FDF2F4] border-[#8F1426]/25',
      };
    default:
      return {
        labelAr: 'قيد المراجعة (10–15 دقيقة)',
        detailAr: 'تم استلام إيصال التحويل وجاري التحقق منه في لوحة التحكم',
        toneClass: 'text-[#8F1426] bg-[#FDF2F4] border-[#8F1426]/22',
      };
  }
}

export function addCartItem(cart: readonly CartEntry[], packageId: string): CartEntry[] {
  const existing = cart.find((item) => item.packageId === packageId);
  if (existing) {
    return cart.map((item) =>
      item.packageId === packageId ? { ...item, quantity: item.quantity + 1 } : item,
    );
  }
  return [...cart, { packageId, quantity: 1 }];
}

export function updateCartQuantity(
  cart: readonly CartEntry[],
  packageId: string,
  delta: number,
): CartEntry[] {
  return cart
    .map((item) =>
      item.packageId === packageId ? { ...item, quantity: item.quantity + delta } : item,
    )
    .filter((item) => item.quantity > 0);
}

export function removeCartItem(cart: readonly CartEntry[], packageId: string): CartEntry[] {
  return cart.filter((item) => item.packageId !== packageId);
}

export function getCartSummary(
  cart: readonly CartEntry[],
  packages: readonly UcPackage[] = UC_CATALOG,
): {
  totalItems: number;
  totalEgp: number;
  totalUc: number;
  lines: Array<{ pkg: UcPackage; quantity: number; lineEgp: number }>;
} {
  const pkgMap = new Map(packages.map((p) => [p.id, p]));
  let totalItems = 0;
  let totalEgp = 0;
  let totalUc = 0;
  const lines: Array<{ pkg: UcPackage; quantity: number; lineEgp: number }> = [];

  for (const entry of cart) {
    if (entry.quantity <= 0) continue;
    const pkg = pkgMap.get(entry.packageId);
    if (!pkg) continue;
    const lineEgp = pkg.priceEgp * entry.quantity;
    totalItems += entry.quantity;
    totalEgp += lineEgp;
    totalUc += (pkg.ucAmount + pkg.bonusUc) * entry.quantity;
    lines.push({ pkg, quantity: entry.quantity, lineEgp });
  }

  return { totalItems, totalEgp, totalUc, lines };
}

export function generateOrderNumber(seed?: number): string {
  if (typeof seed === 'number' && Number.isFinite(seed)) {
    const suffix = String(1000 + (Math.abs(Math.floor(seed)) % 9000));
    return `RP-${suffix}`;
  }
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.getRandomValues) {
    const buf = new Uint32Array(1);
    globalThis.crypto.getRandomValues(buf);
    const num = 10000000 + (buf[0] % 90000000);
    return `RP-${num}`;
  }
  const fallback = 10000000 + Math.floor(Math.random() * 90000000);
  return `RP-${fallback}`;
}

export function filterOrders(orders: readonly StoreOrder[], query: string): StoreOrder[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...orders];
  return orders.filter(
    (order) =>
      order.orderNumber.toLowerCase().includes(q) ||
      order.playerId.toLowerCase().includes(q) ||
      order.playerName.toLowerCase().includes(q) ||
      order.transferRef.toLowerCase().includes(q) ||
      order.senderAccount.toLowerCase().includes(q),
  );
}

export function mergeCloudAndLocalOrders(
  cloudOrders: readonly StoreOrder[],
  localOrders: readonly StoreOrder[],
): StoreOrder[] {
  const map = new Map<string, StoreOrder>();
  for (const order of localOrders) {
    map.set(order.orderNumber, order);
  }
  for (const order of cloudOrders) {
    map.set(order.orderNumber, order);
  }
  return Array.from(map.values()).sort((a, b) =>
    b.createdAtIso.localeCompare(a.createdAtIso),
  );
}

const SAFE_RECEIPT_DATA_URL_RE = /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/;

function sanitizeStoredReceiptUrl(url: unknown): string | undefined {
  if (typeof url !== 'string' || url.length === 0 || url.length > 220000) {
    return undefined;
  }
  return SAFE_RECEIPT_DATA_URL_RE.test(url) ? url : undefined;
}

export function loadStoredOrders(): StoreOrder[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(ORDERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is StoreOrder => Boolean(item && typeof item === 'object' && typeof item.orderNumber === 'string'))
      .map((order) => ({
        ...order,
        receiptPreviewUrl: sanitizeStoredReceiptUrl(order.receiptPreviewUrl),
      }));
  } catch {
    return [];
  }
}

export function saveStoredOrders(orders: readonly StoreOrder[]): void {
  if (typeof window === 'undefined') return;
  try {
    const serializable = orders.map((order) => ({
      ...order,
      receiptPreviewUrl: sanitizeStoredReceiptUrl(order.receiptPreviewUrl),
    }));
    window.localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(serializable));
  } catch {
    try {
      const lite = orders.map((order) => ({ ...order, receiptPreviewUrl: undefined }));
      window.localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(lite));
    } catch {
      // Ignore storage quota issues.
    }
  }
}

const PREFS_STORAGE_KEY = 'red_power_prefs_v1';

export function loadSavedPreferences(): SavedUserPreferences {
  if (typeof window === 'undefined') {
    return { savedPubgId: '', preferredProviderId: 'instapay', savedPhone: '' };
  }
  try {
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return { savedPubgId: '', preferredProviderId: 'instapay', savedPhone: '' };
    const parsed = JSON.parse(raw) as Partial<SavedUserPreferences>;
    return {
      savedPubgId: typeof parsed.savedPubgId === 'string' ? sanitizePubgId(parsed.savedPubgId) : '',
      preferredProviderId:
        parsed.preferredProviderId &&
        ['instapay', 'vodafone', 'orange', 'etisalat', 'wepay'].includes(parsed.preferredProviderId)
          ? parsed.preferredProviderId
          : 'instapay',
      savedPhone:
        typeof parsed.savedPhone === 'string'
          ? parsed.savedPhone.replace(/[^0-9+ ]/g, '').trim().slice(0, 24)
          : '',
    };
  } catch {
    return { savedPubgId: '', preferredProviderId: 'instapay', savedPhone: '' };
  }
}

export function saveUserPreferences(prefs: SavedUserPreferences): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota issues.
  }
}

const COUPONS_STORAGE_KEY = 'red_power_coupons_v1';

export function loadStoredCoupons(): CouponOffer[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(COUPONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter(
      (item): item is CouponOffer =>
        Boolean(item && typeof item === 'object' && typeof (item as CouponOffer).code === 'string'),
    );
  } catch {
    return [];
  }
}

export function saveStoredCoupons(coupons: readonly CouponOffer[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(COUPONS_STORAGE_KEY, JSON.stringify(coupons));
  } catch {
    // Ignore storage quota issues.
  }
}
