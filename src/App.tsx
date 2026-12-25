import {
  Suspense,
  lazy,
  startTransition,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { X } from 'lucide-react';
import type { User } from 'firebase/auth';
import { AnnouncementBar } from './components/AnnouncementBar';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FaqPoliciesSection } from './components/FaqPoliciesSection';
import { HeroSection } from './components/HeroSection';
import { HowItWorksSection } from './components/HowItWorksSection';
import { IntroSlashCurtain, RedPowerLogoMark } from './components/IntroSlashCurtain';
import { PaymentLogosStrip } from './components/PaymentLogosStrip';
import { ReviewsSection } from './components/ReviewsSection';
import { SiteHeader } from './components/SiteHeader';
import { StoreFooter } from './components/StoreFooter';
import { isAdminAppUser, type AppUser } from './lib/auth';
import {
  deleteServerCoupon,
  deleteServerReview,
  fetchLocalSession,
  fetchServerCoupons,
  fetchServerOrders,
  fetchServerReviews,
  fetchServerStoreSettings,
  isLocalBackendAvailable,
  loginAdminWithPassword,
  logoutLocalSession,
  saveServerCoupon,
  saveServerStoreSettings,
  syncFirebaseSession,
  updateServerOrderStatus,
} from './services/localApi';
import { fetchPublicReviewsFast } from './services/reviewsPublicApi';
import { applyViewSeo, syncReviewsStructuredData } from './utils/seo';
import { playConfirmChime } from './utils/soundEffects';
import { useTheme } from './utils/theme';
import {
  DEFAULT_STORE_SETTINGS,
  getOrderStatusMeta,
  loadSavedPreferences,
  loadSiteContentConfig,
  loadStoredCoupons,
  loadStoredOrders,
  mergeCloudAndLocalOrders,
  saveSiteContentConfig,
  saveStoredCoupons,
  saveStoredOrders,
  saveUserPreferences,
  type CouponOffer,
  type CustomerReview,
  type OrderStatus,
  type PolicyKey,
  type SavedUserPreferences,
  type SiteContentConfig,
  type StoreNotification,
  type StoreOrder,
  type StoreSettings,
} from './utils/storeData';

// Code-split secondary views for a lean initial Home bundle, with background preloaders
// so clicking "اشحن الآن" or "حسابي" opens instantaneously without a loading screen.
const loadTopUpFlowPage = () =>
  import('./components/TopUpFlowPage').then((m) => ({ default: m.TopUpFlowPage }));
const loadOrderTrackingView = () =>
  import('./components/OrderTrackingView').then((m) => ({ default: m.OrderTrackingView }));
const loadAccountOrdersView = () =>
  import('./components/AccountOrdersView').then((m) => ({ default: m.AccountOrdersView }));
const loadAdminDashboardView = () =>
  import('./components/AdminDashboardView').then((m) => ({ default: m.AdminDashboardView }));
const loadPolicyPageView = () =>
  import('./components/PolicyPageView').then((m) => ({ default: m.PolicyPageView }));

const TopUpFlowPage = lazy(loadTopUpFlowPage);
const OrderTrackingView = lazy(loadOrderTrackingView);
const AccountOrdersView = lazy(loadAccountOrdersView);
const AdminDashboardView = lazy(loadAdminDashboardView);
const PolicyPageView = lazy(loadPolicyPageView);

let secondaryViewsPreloaded = false;
function preloadSecondaryViews(): void {
  if (secondaryViewsPreloaded) return;
  secondaryViewsPreloaded = true;
  void loadTopUpFlowPage();
  void loadAccountOrdersView();
  void loadOrderTrackingView();
  void loadPolicyPageView();
}

const READ_NOTIFS_STORAGE_KEY = 'red_power_read_notifs_v1';
const FB_AUTH_HINT_KEY = 'red_power_fb_auth_hint_v1';

function loadReadNotificationIds(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = window.localStorage.getItem(READ_NOTIFS_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.map(String)) : new Set();
  } catch {
    return new Set();
  }
}

function saveReadNotificationIds(ids: Set<string>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(READ_NOTIFS_STORAGE_KEY, JSON.stringify(Array.from(ids).slice(-100)));
  } catch {
    // Ignore storage quota errors
  }
}

function hasFirebaseAuthHint(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (window.localStorage.getItem(FB_AUTH_HINT_KEY) === '1') return true;
    // Detect existing Firebase persistence entries in localStorage without loading Firebase SDK
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith('firebase:authUser:')) return true;
    }
  } catch {
    // Ignore storage access errors
  }
  return false;
}

function setFirebaseAuthHint(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (enabled) {
      window.localStorage.setItem(FB_AUTH_HINT_KEY, '1');
    } else {
      window.localStorage.removeItem(FB_AUTH_HINT_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

function toAppUserFromFirebase(user: User): AppUser {
  const email = user.email ?? null;
  const admin = isAdminAppUser({ email, emailVerified: user.emailVerified });
  const provider = user.providerData.some((info) => info.providerId === 'google.com')
    ? 'google'
    : 'firebase';
  return {
    uid: user.uid,
    displayName: user.displayName ?? (email ? email.split('@')[0] : null),
    email,
    emailVerified: user.emailVerified,
    role: admin ? 'admin' : 'customer',
    provider,
  };
}

type AppView = 'home' | 'topup' | 'track' | 'account' | 'admin' | 'policy';

const VALID_POLICY_KEYS: readonly PolicyKey[] = ['refund', 'terms', 'privacy', 'faq'];

function getInitialTrackCode(): string {
  if (typeof window === 'undefined') return '';
  return new URLSearchParams(window.location.search).get('track')?.trim().toUpperCase() ?? '';
}

/** Promo posters / QR codes link to `/?coupon=RP25` — hydrate that code straight into checkout. */
function getInitialCouponCode(): string {
  if (typeof window === 'undefined') return '';
  return new URLSearchParams(window.location.search).get('coupon')?.trim().toUpperCase() ?? '';
}

function appRelativePathname(pathname: string): string {
  const normalizedPath = pathname.replace(/\/+$/, '').toLowerCase();
  const basePath = (import.meta.env?.BASE_URL ?? '/').replace(/\/+$/, '').toLowerCase();
  return basePath && normalizedPath.startsWith(`${basePath}/`)
    ? normalizedPath.slice(basePath.length)
    : normalizedPath;
}

function isHiddenAdminLocation(): boolean {
  if (typeof window === 'undefined') return false;
  const hash = window.location.hash.toLowerCase();
  return appRelativePathname(window.location.pathname) === '/rp-admin' || hash === '#rp-admin';
}

function shouldSkipIntro(): boolean {
  if (typeof window === 'undefined') return true;
  const params = new URLSearchParams(window.location.search);
  return params.get('autostart') === '1' || params.get('studioPreview') === '1';
}

function ViewLoadingFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-screen items-center justify-center bg-[#F3F5F8] text-sm font-bold text-[#475061] dark:bg-[#0B0D12] dark:text-[#A8B0BE]"
    >
      <div className="flex flex-col items-center gap-3.5">
        <div className="rounded-2xl border border-white/15 bg-[#12151D] px-6 py-3.5 shadow-lg">
          <RedPowerLogoMark heightClass="h-8 sm:h-9" priority />
        </div>
        <span>جاري التجهيز...</span>
      </div>
    </div>
  );
}

export default function App() {
  const { isDark, toggleTheme } = useTheme();
  const initialTrack = useMemo(() => getInitialTrackCode(), []);
  const initialCoupon = useMemo(() => getInitialCouponCode(), []);
  const initialHiddenAdmin = useMemo(() => isHiddenAdminLocation(), []);
  const [showIntro, setShowIntro] = useState<boolean>(() => !shouldSkipIntro());
  const [activeView, setActiveView] = useState<AppView>(() =>
    initialHiddenAdmin ? 'admin' : initialTrack ? 'track' : initialCoupon ? 'topup' : 'home',
  );
  const [activePolicyKey, setActivePolicyKey] = useState<PolicyKey>('refund');
  const [accountInitialCode, setAccountInitialCode] = useState<string>(initialTrack);
  const [trackInitialCode, setTrackInitialCode] = useState<string>(initialTrack);
  const [pendingCouponCode, setPendingCouponCode] = useState<string>(initialCoupon);
  const [savedPrefs, setSavedPrefs] = useState<SavedUserPreferences>(loadSavedPreferences);
  const [coupons, setCoupons] = useState<CouponOffer[]>(loadStoredCoupons);
  const [cloudReviews, setCloudReviews] = useState<CustomerReview[]>([]);
  const [storeSettings, setStoreSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [siteContent, setSiteContent] = useState<SiteContentConfig>(loadSiteContentConfig);
  const [studioDarkOverride, setStudioDarkOverride] = useState<boolean | null>(null);
  const [readNotifIds, setReadNotifIds] = useState<Set<string>>(loadReadNotificationIds);
  const seenPendingRef = useRef<Set<string> | null>(null);

  const handleIntroComplete = useCallback(() => {
    setShowIntro(false);
    preloadSecondaryViews();
  }, []);

  // Silently warm up Top-Up / Account / Tracking chunks on first user interaction or idle
  // so clicking "اشحن الآن" or "حسابي" opens instantaneously with zero loading page.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const warmUp = () => preloadSecondaryViews();

    window.addEventListener('pointerdown', warmUp, { once: true, passive: true });
    window.addEventListener('pointermove', warmUp, { once: true, passive: true });
    window.addEventListener('touchstart', warmUp, { once: true, passive: true });
    window.addEventListener('keydown', warmUp, { once: true, passive: true });

    let idleId: number | null = null;
    let fallbackTimer: number | null = null;
    const win = window as Window & {
      requestIdleCallback?: (cb: IdleRequestCallback, opts?: IdleRequestOptions) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (!showIntro) {
      if (typeof win.requestIdleCallback === 'function') {
        idleId = win.requestIdleCallback(warmUp, { timeout: 1200 });
      } else {
        fallbackTimer = window.setTimeout(warmUp, 350);
      }
    }

    return () => {
      window.removeEventListener('pointerdown', warmUp);
      window.removeEventListener('pointermove', warmUp);
      window.removeEventListener('touchstart', warmUp);
      window.removeEventListener('keydown', warmUp);
      if (idleId !== null && typeof win.cancelIdleCallback === 'function') {
        win.cancelIdleCallback(idleId);
      }
      if (fallbackTimer !== null) {
        window.clearTimeout(fallbackTimer);
      }
    };
  }, [showIntro]);

  // Lazy cloud hydration flags (prevents Firestore connections on initial anonymous Home load)
  const publicDataHydratedRef = useRef(false);
  const reviewsHydratedRef = useRef(false);
  const authSubscribedRef = useRef(false);
  const authUnsubRef = useRef<(() => void) | null>(null);

  // Live Same-Origin Web Studio iframe preview sync (`/?autostart=1&studioPreview=1`)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const isStudioPreview = new URLSearchParams(window.location.search).get('studioPreview') === '1';
    if (!isStudioPreview) return;

    const handleStudioMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const msg = event.data as {
        type?: string;
        siteContent?: SiteContentConfig;
        previewDark?: boolean;
      } | null;
      if (!msg || msg.type !== 'RP_STUDIO_SYNC') return;
      if (msg.siteContent) {
        setSiteContent(msg.siteContent);
      }
      if (typeof msg.previewDark === 'boolean') {
        setStudioDarkOverride(msg.previewDark);
        document.documentElement.classList.toggle('dark', msg.previewDark);
      }
    };

    window.addEventListener('message', handleStudioMessage);
    window.parent?.postMessage({ type: 'RP_STUDIO_READY' }, window.location.origin);
    return () => window.removeEventListener('message', handleStudioMessage);
  }, []);

  const effectiveIsDark = studioDarkOverride ?? isDark;

  // Combined Firebase Auth + Local Server Session state
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [localUser, setLocalUser] = useState<AppUser | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [cloudSyncNotice, setCloudSyncNotice] = useState<string | null>(null);

  const authUser = useMemo<AppUser | null>(() => {
    if (localUser?.role === 'admin') return localUser;
    if (firebaseUser) return toAppUserFromFirebase(firebaseUser);
    return localUser;
  }, [firebaseUser, localUser]);

  const isFirebaseAdmin = useMemo(
    () =>
      Boolean(
        firebaseUser &&
          isAdminAppUser({
            email: firebaseUser.email,
            emailVerified: firebaseUser.emailVerified,
          }),
      ),
    [firebaseUser],
  );
  const isAdmin = useMemo(
    () => localUser?.role === 'admin' || isFirebaseAdmin,
    [localUser, isFirebaseAdmin],
  );

  useEffect(() => {
    if (!authError && !cloudSyncNotice) return;
    const timer = window.setTimeout(() => {
      setAuthError(null);
      setCloudSyncNotice(null);
    }, 6500);
    return () => window.clearTimeout(timer);
  }, [authError, cloudSyncNotice]);

  // Orders: local persisted + server persisted + real-time Firestore cloud sync
  const [localOrders, setLocalOrders] = useState<StoreOrder[]>(loadStoredOrders);
  const [serverOrders, setServerOrders] = useState<StoreOrder[]>([]);
  const [cloudOrders, setCloudOrders] = useState<StoreOrder[]>([]);

  // Lazy Firebase Auth bootstrapper: never loads firebase/auth, iframe.js, or apis.google.com
  // until a returning signed-in user is detected OR the user opens Account/Admin OR clicks Sign In.
  const ensureFirebaseAuthListener = useCallback(async () => {
    if (authSubscribedRef.current) return;
    authSubscribedRef.current = true;
    try {
      const fbMod = await import('./lib/firebase');
      const unsub = await fbMod.subscribeAuthState((user) => {
        setFirebaseUser(user);
        setAuthReady(true);
        setAuthError(null);
        setFirebaseAuthHint(Boolean(user));
        if (user && user.emailVerified) {
          void import('./services/orderService')
            .then(({ syncUserProfile }) => syncUserProfile(user))
            .then((linkedPubgId) => {
              if (!linkedPubgId) return;
              setSavedPrefs((current) => {
                if (current.savedPubgId === linkedPubgId) return current;
                const next = { ...current, savedPubgId: linkedPubgId };
                saveUserPreferences(next);
                return next;
              });
            })
            .catch(() => {
              setCloudSyncNotice('تعذر تحميل معرف PUBG المرتبط بحسابك حالياً.');
            });
          if (isLocalBackendAvailable()) {
            void user
              .getIdToken()
              .then((token) => syncFirebaseSession(token))
              .then((synced) => {
                if (synced.user) {
                  setLocalUser(synced.user);
                }
              })
              .catch(() => {});
          }
        }
      });
      authUnsubRef.current = unsub;
      void fbMod.consumeGoogleRedirectResult();
    } catch {
      authSubscribedRef.current = false;
      setAuthReady(true);
    }
  }, []);

  useEffect(() => {
    return () => {
      authUnsubRef.current?.();
      authUnsubRef.current = null;
    };
  }, []);

  // Lazy one-shot Firestore public store hydration (settings, coupons, siteContent) with 6s timeout
  const hydratePublicStoreData = useCallback(() => {
    if (publicDataHydratedRef.current) return;
    publicDataHydratedRef.current = true;
    void import('./services/orderService')
      .then(async ({ fetchCloudCouponsOnce, fetchSiteContentOnce, fetchStoreSettingsOnce }) => {
        const [cloudCoupons, settings, remoteContent] = await Promise.all([
          fetchCloudCouponsOnce(6000),
          fetchStoreSettingsOnce(6000),
          fetchSiteContentOnce(6000),
        ]);
        if (cloudCoupons !== null) {
          setCoupons(cloudCoupons);
          saveStoredCoupons(cloudCoupons);
        }
        if (settings) {
          setStoreSettings(settings);
        }
        if (remoteContent) {
          setSiteContent(remoteContent);
          saveSiteContentConfig(remoteContent);
        }
      })
      .catch(() => {
        // Fallback silently to local defaults / cached values
      });
  }, []);

  // Re-fetch live coupons from Firestore when entering Checkout / Account so admin deletes/toggles take effect immediately
  const refreshCloudCoupons = useCallback(() => {
    void import('./services/orderService')
      .then(({ fetchCloudCouponsOnce }) => fetchCloudCouponsOnce(6000))
      .then((cloudCoupons) => {
        if (cloudCoupons !== null) {
          setCoupons(cloudCoupons);
          saveStoredCoupons(cloudCoupons);
        }
      })
      .catch(() => {});
  }, []);

  // Fetch real cloud Firestore reviews reliably on Home mount (~80ms REST first, SDK fallback)
  const hydrateCloudReviews = useCallback((force = false) => {
    if (reviewsHydratedRef.current && !force) return;
    reviewsHydratedRef.current = true;
    void fetchPublicReviewsFast(4500)
      .then(async (fastReviews) => {
        if (fastReviews !== null) {
          if (fastReviews.length > 0) {
            setCloudReviews(fastReviews);
          } else {
            reviewsHydratedRef.current = false;
          }
          return;
        }
        const { fetchCloudReviewsOnce } = await import('./services/orderService');
        const sdkReviews = await fetchCloudReviewsOnce(8000);
        if (sdkReviews.length > 0) {
          setCloudReviews(sdkReviews);
        } else {
          reviewsHydratedRef.current = false;
        }
      })
      .catch(() => {
        reviewsHydratedRef.current = false;
      });
  }, []);

  useEffect(() => {
    hydrateCloudReviews(false);
  }, [hydrateCloudReviews]);

  // Sync browser hash & path navigation for hidden admin (/rp-admin or #rp-admin) and policy routes
  useEffect(() => {
    const syncFromLocation = () => {
      if (isHiddenAdminLocation()) {
        setActiveView('admin');
        return;
      }
      const hash = window.location.hash;
      if (hash.startsWith('#policy-')) {
        const key = hash.replace('#policy-', '') as PolicyKey;
        if (VALID_POLICY_KEYS.includes(key)) {
          setActivePolicyKey(key);
          setActiveView('policy');
          return;
        }
      }
      if (activeView === 'policy' && !hash.startsWith('#policy-')) {
        setActiveView('home');
      }
    };
    window.addEventListener('hashchange', syncFromLocation);
    window.addEventListener('popstate', syncFromLocation);
    return () => {
      window.removeEventListener('hashchange', syncFromLocation);
      window.removeEventListener('popstate', syncFromLocation);
    };
  }, [activeView]);

  // Hydrate Express local API ONLY when the Express server is available (zero 404s on static hosts)
  useEffect(() => {
    if (!isLocalBackendAvailable()) return;
    let active = true;
    void (async () => {
      const [session, serverSettings, srvCoupons, srvReviews] = await Promise.all([
        fetchLocalSession(),
        fetchServerStoreSettings(),
        fetchServerCoupons(),
        fetchServerReviews(),
      ]);
      if (!active) return;
      setLocalUser(session.user);
      if (serverSettings) {
        setStoreSettings(serverSettings);
      }
      if (srvCoupons.length > 0 && !publicDataHydratedRef.current) {
        setCoupons(srvCoupons);
        saveStoredCoupons(srvCoupons);
      }
      if (srvReviews.length > 0) {
        setCloudReviews(srvReviews);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Only bootstrap Firebase Auth automatically if user already has a prior Firebase session hint
  useEffect(() => {
    if (hasFirebaseAuthHint() || initialHiddenAdmin) {
      void ensureFirebaseAuthListener();
    }
  }, [ensureFirebaseAuthListener, initialHiddenAdmin]);

  // Hydrate live Firestore store settings, siteContent (prices/offers/banners/WhatsApp) and coupons
  // once after the intro settles on Home idle (one-shot getDoc/getDocs, zero blocking on FCP/LCP).
  useEffect(() => {
    if (typeof window === 'undefined' || showIntro || activeView !== 'home') return;
    if (publicDataHydratedRef.current) return;

    const win = window as Window & {
      requestIdleCallback?: (cb: IdleRequestCallback, opts?: IdleRequestOptions) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    let idleId: number | null = null;
    let fallbackTimer: number | null = null;
    const runHydration = () => hydratePublicStoreData();

    if (typeof win.requestIdleCallback === 'function') {
      idleId = win.requestIdleCallback(runHydration, { timeout: 1500 });
    } else {
      fallbackTimer = window.setTimeout(runHydration, 750);
    }

    return () => {
      if (idleId !== null && typeof win.cancelIdleCallback === 'function') {
        win.cancelIdleCallback(idleId);
      }
      if (fallbackTimer !== null) {
        window.clearTimeout(fallbackTimer);
      }
    };
  }, [activeView, hydratePublicStoreData, showIntro]);

  // Lazily hydrate cloud data & auth when navigating to interactive views
  useEffect(() => {
    if (activeView === 'topup') {
      hydratePublicStoreData();
      refreshCloudCoupons();
    } else if (activeView === 'track') {
      hydratePublicStoreData();
    } else if (activeView === 'account') {
      hydratePublicStoreData();
      refreshCloudCoupons();
      void ensureFirebaseAuthListener();
    } else if (activeView === 'admin') {
      hydratePublicStoreData();
      hydrateCloudReviews();
      void ensureFirebaseAuthListener();
    }
  }, [activeView, ensureFirebaseAuthListener, hydrateCloudReviews, hydratePublicStoreData, refreshCloudCoupons]);

  // Keep Admin Dashboard live-synced with Firestore coupons, reviews, settings, and siteContent
  useEffect(() => {
    if (activeView !== 'admin' || !isFirebaseAdmin) return;
    let cancelled = false;
    const unsubs: Array<() => void> = [];

    void import('./services/orderService')
      .then(
        ({
          subscribeCloudCoupons,
          subscribeCloudReviews,
          subscribeSiteContent,
          subscribeStoreSettings,
        }) => {
          if (cancelled) return;
          unsubs.push(
            subscribeCloudCoupons((cloudCoupons) => {
              setCoupons(cloudCoupons);
              saveStoredCoupons(cloudCoupons);
            }),
          );
          unsubs.push(
            subscribeCloudReviews((reviews) => {
              setCloudReviews(reviews);
            }),
          );
          unsubs.push(
            subscribeStoreSettings((settings) => {
              setStoreSettings(settings);
            }),
          );
          unsubs.push(
            subscribeSiteContent(
              (remoteContent) => {
                setSiteContent(remoteContent);
                saveSiteContentConfig(remoteContent);
              },
              undefined,
              { autoCleanSeoHero: true },
            ),
          );
        },
      )
      .catch(() => {});

    return () => {
      cancelled = true;
      for (const unsub of unsubs) {
        unsub();
      }
    };
  }, [activeView, isFirebaseAdmin]);

  // Keep page title, meta description, canonical URL, and robots tags synced per active view
  useEffect(() => {
    applyViewSeo(activeView, activePolicyKey);
  }, [activeView, activePolicyKey]);

  // Keep ProductGroup JSON-LD aggregateRating & reviews in strict live parity with real Firestore reviews
  useEffect(() => {
    if (cloudReviews.length > 0) {
      syncReviewsStructuredData(cloudReviews);
    }
  }, [cloudReviews]);

  // Refresh server orders whenever signed-in user or admin state changes (when backend exists)
  useEffect(() => {
    if (!authUser || !isLocalBackendAvailable()) {
      setServerOrders([]);
      return;
    }
    let active = true;
    void fetchServerOrders().then((orders) => {
      if (active) setServerOrders(orders);
    });
    return () => {
      active = false;
    };
  }, [authUser?.uid, isAdmin]);

  // Subscribe to Firestore orders strictly when Firebase Auth is ready & user is signed in
  const firebaseUid = firebaseUser?.uid ?? null;
  useEffect(() => {
    if (!authReady || !firebaseUid) {
      setCloudOrders([]);
      setCloudSyncNotice(null);
      seenPendingRef.current = null;
      return;
    }

    let cancelled = false;
    let unsubscribe: (() => void) | null = null;
    setCloudSyncNotice(null);
    seenPendingRef.current = null;

    const handleSyncOrders = (orders: StoreOrder[]) => {
      setCloudSyncNotice(null);
      if (isFirebaseAdmin) {
        const pendingIds = new Set(
          orders.filter((o) => o.status === 'pending_review').map((o) => o.orderNumber),
        );
        if (seenPendingRef.current !== null) {
          for (const id of pendingIds) {
            if (!seenPendingRef.current.has(id)) {
              playConfirmChime();
              break;
            }
          }
        }
        seenPendingRef.current = pendingIds;
      }
      setCloudOrders(orders);
    };
    const handleSyncError = (messageAr: string) => {
      setCloudSyncNotice(messageAr);
    };

    void import('./services/orderService')
      .then(({ subscribeAllAdminOrders, subscribeCustomerOrders }) => {
        if (cancelled) return;
        unsubscribe = isFirebaseAdmin
          ? subscribeAllAdminOrders(handleSyncOrders, handleSyncError)
          : subscribeCustomerOrders(firebaseUid, handleSyncOrders, handleSyncError);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [authReady, firebaseUid, isFirebaseAdmin]);

  // Persist local orders
  useEffect(() => {
    saveStoredOrders(localOrders);
  }, [localOrders]);

  const allOrders = useMemo(
    () => mergeCloudAndLocalOrders([...cloudOrders, ...serverOrders], localOrders),
    [cloudOrders, serverOrders, localOrders],
  );

  const activeOrdersCount = useMemo(
    () => allOrders.filter((o) => o.status === 'pending_review' || o.status === 'processing').length,
    [allOrders],
  );

  // Real notifications derived strictly from actual orders (empty when none exist)
  const realNotifications = useMemo<StoreNotification[]>(() => {
    return allOrders.slice(0, 8).map((order) => {
      const meta = getOrderStatusMeta(order.status);
      const timeLabel = (() => {
        try {
          return new Date(order.updatedAtIso || order.createdAtIso).toLocaleDateString('ar-EG', {
            month: 'short',
            day: 'numeric',
          });
        } catch {
          return '';
        }
      })();
      return {
        id: `${order.orderNumber}:${order.status}`,
        titleAr: `طلب ${order.orderNumber} — ${meta.labelAr}`,
        bodyAr: order.adminNote?.trim() || `${order.itemsSummaryAr} · ${order.playerName}`,
        timeAr: timeLabel,
      };
    });
  }, [allOrders]);

  const unreadNotifications = useMemo(
    () => realNotifications.filter((n) => !readNotifIds.has(n.id)).length,
    [realNotifications, readNotifIds],
  );

  const handleMarkNotificationsRead = useCallback(() => {
    setReadNotifIds((prev) => {
      const next = new Set(prev);
      for (const n of realNotifications) next.add(n.id);
      saveReadNotificationIds(next);
      return next;
    });
  }, [realNotifications]);

  const handleSavePrefs = useCallback(
    async (next: SavedUserPreferences) => {
      if (firebaseUser?.emailVerified) {
        const { syncUserProfile } = await import('./services/orderService');
        await syncUserProfile(firebaseUser, next.savedPubgId);
      }
      setSavedPrefs(next);
      saveUserPreferences(next);
    },
    [firebaseUser],
  );

  const handleUpdateCoupons = useCallback((next: CouponOffer[]) => {
    setCoupons(next);
    saveStoredCoupons(next);
  }, []);

  const handleSaveCoupon = useCallback(
    async (coupon: CouponOffer, isNew: boolean) => {
      if (isFirebaseAdmin) {
        try {
          const { upsertCouponInFirestore } = await import('./services/orderService');
          await upsertCouponInFirestore(coupon, isNew);
        } catch (error) {
          setCloudSyncNotice('تعذر حفظ الكوبون في قاعدة البيانات — تحقق من تسجيل الدخول بحساب الأدمن.');
          throw error;
        }
      }
      if (localUser?.role === 'admin' && isLocalBackendAvailable()) {
        await saveServerCoupon(coupon);
      }
      setCoupons((prev) => {
        const exists = prev.some((c) => c.code.toUpperCase() === coupon.code.toUpperCase());
        const next = exists
          ? prev.map((c) => (c.code.toUpperCase() === coupon.code.toUpperCase() ? coupon : c))
          : [coupon, ...prev];
        saveStoredCoupons(next);
        return next;
      });
    },
    [isFirebaseAdmin, localUser],
  );

  const handleDeleteCoupon = useCallback(
    async (code: string) => {
      if (isFirebaseAdmin) {
        try {
          const { deleteCouponInFirestore } = await import('./services/orderService');
          await deleteCouponInFirestore(code);
        } catch (error) {
          setCloudSyncNotice('تعذر حذف الكوبون من قاعدة البيانات — تحقق من تسجيل الدخول بحساب الأدمن.');
          throw error;
        }
      }
      if (localUser?.role === 'admin' && isLocalBackendAvailable()) {
        await deleteServerCoupon(code);
      }
      setCoupons((prev) => {
        const next = prev.filter((c) => c.code.toUpperCase() !== code.toUpperCase());
        saveStoredCoupons(next);
        return next;
      });
    },
    [isFirebaseAdmin, localUser],
  );

  const handleDeleteReview = useCallback(
    async (reviewId: string) => {
      if (isFirebaseAdmin) {
        try {
          const { deleteReviewInFirestore } = await import('./services/orderService');
          await deleteReviewInFirestore(reviewId);
        } catch {
          // Silent fallback
        }
      }
      if (localUser?.role === 'admin' && isLocalBackendAvailable()) {
        await deleteServerReview(reviewId);
      }
      setCloudReviews((prev) => prev.filter((r) => r.id !== reviewId));
    },
    [isFirebaseAdmin, localUser],
  );

  const handleSaveSettings = useCallback(
    async (next: StoreSettings) => {
      if (isFirebaseAdmin) {
        try {
          const { saveStoreSettingsInFirestore } = await import('./services/orderService');
          await saveStoreSettingsInFirestore(next);
        } catch {
          // Silent fallback
        }
      }
      if (localUser?.role === 'admin' && isLocalBackendAvailable()) {
        const saved = await saveServerStoreSettings(next);
        setStoreSettings(saved);
        return;
      }
      setStoreSettings(next);
    },
    [isFirebaseAdmin, localUser],
  );

  const handleSaveSiteContent = useCallback(
    (next: SiteContentConfig) => {
      setSiteContent(next);
      saveSiteContentConfig(next);
      if (isFirebaseAdmin) {
        void import('./services/orderService')
          .then(({ saveSiteContentInFirestore }) => saveSiteContentInFirestore(next))
          .catch(() => {
            setCloudSyncNotice('تم حفظ التعديلات محلياً، لكن تعذر مزامنتها مع Firestore.');
          });
      }
    },
    [isFirebaseAdmin],
  );

  const handleSignInGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      await ensureFirebaseAuthListener();
      const { signInWithGooglePopup } = await import('./lib/firebase');
      const signedUser = await signInWithGooglePopup();
      if (signedUser) {
        setFirebaseAuthHint(true);
      }
    } catch (error) {
      const { formatFirebaseAuthErrorAr } = await import('./lib/firebase');
      const msg = formatFirebaseAuthErrorAr(error);
      if (!msg) return;
      setAuthError(msg);
    }
  }, [ensureFirebaseAuthListener]);

  const handleAdminPasswordLogin = useCallback(async (username: string, password: string) => {
    setAuthError(null);
    const result = await loginAdminWithPassword({ username, password });
    setLocalUser(result.user);
    const orders = await fetchServerOrders();
    setServerOrders(orders);
  }, []);

  const handleSignOut = useCallback(async () => {
    setAuthError(null);
    setFirebaseAuthHint(false);
    try {
      await logoutLocalSession();
      setLocalUser(null);
      setServerOrders([]);
    } catch {
      // Ignore local logout error on static hosting
    }
    try {
      if (firebaseUser) {
        const { signOutAccount } = await import('./lib/firebase');
        await signOutAccount();
      }
    } catch {
      // Ignore Firebase sign-out transient error
    }
  }, [firebaseUser]);

  const handleOrderCreated = useCallback((newOrder: StoreOrder) => {
    setLocalOrders((prev) => [newOrder, ...prev.filter((o) => o.orderNumber !== newOrder.orderNumber)]);
    setServerOrders((prev) => [newOrder, ...prev.filter((o) => o.orderNumber !== newOrder.orderNumber)]);
    setPendingCouponCode('');
    if (newOrder.customerPhone) {
      setSavedPrefs((prev) => {
        const next = { ...prev, savedPhone: newOrder.customerPhone };
        saveUserPreferences(next);
        return next;
      });
    }
  }, []);

  const handleUpdateOrderStatus = useCallback(
    async (orderNumber: string, status: OrderStatus, adminNote: string) => {
      const target = allOrders.find((o) => o.orderNumber === orderNumber);
      if (target?.source === 'cloud' && isFirebaseAdmin) {
        try {
          const { updateOrderStatusInFirestore } = await import('./services/orderService');
          await updateOrderStatusInFirestore(orderNumber, status, adminNote);
        } catch {
          // Silent fallback
        }
      }
      if (localUser?.role === 'admin' && isLocalBackendAvailable()) {
        try {
          await updateServerOrderStatus(orderNumber, status, adminNote);
        } catch {
          // Silent fallback
        }
      }
      const nowIso = new Date().toISOString();
      setServerOrders((prev) =>
        prev.map((order) =>
          order.orderNumber === orderNumber
            ? { ...order, status, adminNote, updatedAtIso: nowIso }
            : order,
        ),
      );
      setLocalOrders((prev) =>
        prev.map((order) =>
          order.orderNumber === orderNumber
            ? { ...order, status, adminNote, updatedAtIso: nowIso }
            : order,
        ),
      );
    },
    [allOrders, isFirebaseAdmin, localUser],
  );

  const handleOpenHome = () => {
    const url = new URL(window.location.href);
    let urlChanged = false;
    if (appRelativePathname(url.pathname) === '/rp-admin') {
      url.pathname = import.meta.env?.BASE_URL ?? '/';
      urlChanged = true;
    }
    if (url.hash.startsWith('#policy-') || url.hash.toLowerCase() === '#rp-admin') {
      url.hash = '';
      urlChanged = true;
    }
    if (url.searchParams.has('track')) {
      url.searchParams.delete('track');
      urlChanged = true;
    }
    if (url.searchParams.has('coupon')) {
      url.searchParams.delete('coupon');
      urlChanged = true;
    }
    if (urlChanged) {
      window.history.replaceState(null, '', url.pathname + url.search + url.hash);
    }
    setActiveView('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenTopUp = () => {
    void loadTopUpFlowPage();
    startTransition(() => {
      setActiveView('topup');
    });
  };

  const handleApplyCouponToTopUp = (couponCode: string) => {
    void loadTopUpFlowPage();
    startTransition(() => {
      setPendingCouponCode(couponCode);
      setActiveView('topup');
    });
  };

  const handleOpenTrack = (orderCode = '') => {
    void loadOrderTrackingView();
    startTransition(() => {
      setTrackInitialCode(orderCode);
      setActiveView('track');
    });
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handleOpenAccount = (orderCode = '') => {
    void loadAccountOrdersView();
    startTransition(() => {
      setAccountInitialCode(orderCode);
      setActiveView('account');
    });
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handleOpenAdmin = () => {
    void loadAdminDashboardView();
    startTransition(() => {
      setActiveView('admin');
    });
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handleOpenPolicy = (policyKey: PolicyKey) => {
    void loadPolicyPageView();
    startTransition(() => {
      setActivePolicyKey(policyKey);
      setActiveView('policy');
    });
    window.history.pushState(null, '', `#policy-${policyKey}`);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handleSwitchPolicyTab = (policyKey: PolicyKey) => {
    setActivePolicyKey(policyKey);
    window.history.replaceState(null, '', `#policy-${policyKey}`);
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen w-full max-w-full overflow-x-clip bg-[#F3F5F8] text-[#14171F] transition-colors duration-200 selection:bg-[#8C0C10] selection:text-white dark:bg-[#0B0D12] dark:text-[#F2F4F8]">
        {/* Red Power Signature Logo + Crimson Power-Slash Entrance */}
        {showIntro && (
          <IntroSlashCurtain siteContent={siteContent} onComplete={handleIntroComplete} />
        )}
        {/* Sleek Floating Top Toast for Auth / Sync Notices */}
        {(authError || cloudSyncNotice) && (
          <div
            role="status"
            aria-live="polite"
            className="rp-fade-pop fixed top-4 left-1/2 z-[90] flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-center justify-between gap-3 rounded-2xl border border-white/12 bg-[#111318]/92 px-4 py-3 text-right text-xs font-semibold text-white shadow-[0_18px_40px_-14px_rgba(0,0,0,0.45)] backdrop-blur-xl"
          >
            <span className="leading-relaxed">{authError || cloudSyncNotice}</span>
            <button
              type="button"
              onClick={() => {
                setAuthError(null);
                setCloudSyncNotice(null);
              }}
              aria-label="إغلاق التنبيه"
              className="tap-press flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/12 text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        <Suspense fallback={<ViewLoadingFallback />}>
          {/* VIEW 1: Clean Home Landing Page */}
          {activeView === 'home' && (
          <>
            <AnnouncementBar
              enabled={siteContent.announcementEnabled}
              text={siteContent.announcementText}
            />
            <SiteHeader
              notifications={realNotifications}
              unreadNotifications={unreadNotifications}
              activeOrdersCount={activeOrdersCount}
              userDisplayName={authUser?.displayName ?? null}
              isAdmin={isAdmin}
              isDark={effectiveIsDark}
              onToggleTheme={toggleTheme}
              onMarkNotificationsRead={handleMarkNotificationsRead}
              onOpenAccount={() => handleOpenAccount()}
              onOpenAdmin={handleOpenAdmin}
              onScrollTop={handleOpenHome}
            />

            <main>
              <HeroSection
                whatsappNumber={storeSettings.whatsappNumber}
                siteContent={siteContent}
                onStartTopUp={handleOpenTopUp}
                onOpenTrack={() => handleOpenTrack()}
              />

              <HowItWorksSection siteContent={siteContent} />

              <PaymentLogosStrip />

              <ReviewsSection
                reviews={cloudReviews}
                authUser={authUser}
                onSignInGoogle={handleSignInGoogle}
                onReviewCreated={(rev) => setCloudReviews((prev) => [rev, ...prev])}
                onSectionVisible={hydrateCloudReviews}
              />

              <FaqPoliciesSection onOpenPolicy={handleOpenPolicy} />
            </main>

            <StoreFooter
              whatsappNumber={storeSettings.whatsappNumber}
              onStartTopUp={handleOpenTopUp}
              onOpenTrack={() => handleOpenTrack()}
              onOpenAccount={() => handleOpenAccount()}
              onOpenPolicy={handleOpenPolicy}
            />
          </>
        )}

          {/* VIEW 2: Distraction-Free Full-Screen 5-Step Top-Up Flow */}
          {activeView === 'topup' && (
              <TopUpFlowPage
                authUser={authUser}
                coupons={coupons}
                orders={allOrders}
                storeSettings={storeSettings}
                siteContent={siteContent}
                isDark={isDark}
                onToggleTheme={toggleTheme}
                defaultPubgId={savedPrefs.savedPubgId}
                defaultProviderId={savedPrefs.preferredProviderId}
                defaultPhone={savedPrefs.savedPhone ?? ''}
                initialCouponCode={pendingCouponCode}
                onSignInGoogle={handleSignInGoogle}
                onOrderCreated={handleOrderCreated}
                onExitToHome={handleOpenHome}
                onGoToAccount={(orderCode) =>
                  authUser ? handleOpenAccount(orderCode ?? '') : handleOpenTrack(orderCode ?? '')
                }
              />
            )}

            {/* VIEW 2.5: Standalone Guest-Friendly Order Tracking (Zero Login Wall) */}
            {activeView === 'track' && (
              <OrderTrackingView
                authUser={authUser}
                orders={allOrders}
                initialCode={trackInitialCode}
                whatsappNumber={storeSettings.whatsappNumber}
                isDark={isDark}
                onToggleTheme={toggleTheme}
                onStartTopUp={handleOpenTopUp}
                onOpenAccount={() => handleOpenAccount()}
                onBackHome={handleOpenHome}
              />
            )}

            {/* VIEW 3: 4-Tab Customer Account Portal */}
            {activeView === 'account' && (
              <AccountOrdersView
                authUser={authUser}
                isAdmin={isAdmin}
                orders={allOrders}
                coupons={coupons}
                initialSearchCode={accountInitialCode}
                savedPrefs={savedPrefs}
                isDark={isDark}
                onToggleTheme={toggleTheme}
                authError={authError}
                cloudSyncNotice={cloudSyncNotice}
                canSyncGameAccount={Boolean(firebaseUser?.emailVerified)}
                onSavePrefs={handleSavePrefs}
                onApplyCouponToTopUp={handleApplyCouponToTopUp}
                onSignInGoogle={handleSignInGoogle}
                onSignOut={handleSignOut}
                onStartTopUp={handleOpenTopUp}
                onOpenTrack={() => handleOpenTrack()}
                onOpenAdmin={handleOpenAdmin}
                onBackHome={handleOpenHome}
              />
            )}

            {/* VIEW 4: Executive Admin Dashboard */}
            {activeView === 'admin' && (
              <AdminDashboardView
                authUser={authUser}
                isAdmin={isAdmin}
                isDark={isDark}
                onToggleTheme={toggleTheme}
                orders={allOrders}
                coupons={coupons}
                reviews={cloudReviews}
                storeSettings={storeSettings}
                siteContent={siteContent}
                cloudSyncNotice={cloudSyncNotice}
                authError={authError}
                onSignInGoogle={handleSignInGoogle}
                onAdminPasswordLogin={handleAdminPasswordLogin}
                onSignOut={handleSignOut}
                onUpdateOrderStatus={handleUpdateOrderStatus}
                onSaveCoupon={handleSaveCoupon}
                onDeleteCoupon={handleDeleteCoupon}
                onDeleteReview={handleDeleteReview}
                onSaveSettings={handleSaveSettings}
                onSaveSiteContent={handleSaveSiteContent}
                onUpdateCoupons={handleUpdateCoupons}
                onBackHome={handleOpenHome}
              />
            )}

            {/* VIEW 5: Dedicated Full-Page Policy & Guarantee Center */}
            {activeView === 'policy' && (
              <PolicyPageView
                activePolicyKey={activePolicyKey}
                isDark={isDark}
                onToggleTheme={toggleTheme}
                onSelectPolicy={handleSwitchPolicyTab}
                onStartTopUp={handleOpenTopUp}
                onBackHome={handleOpenHome}
              />
            )}
        </Suspense>
      </div>
    </ErrorBoundary>
  );
}
