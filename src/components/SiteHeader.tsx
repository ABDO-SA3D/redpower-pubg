import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Bell, CheckCheck, CircleUserRound, Moon, Shield, Sun } from 'lucide-react';
import { RedPowerRibbonLogo } from './IntroSlashCurtain';
import type { StoreNotification } from '../utils/storeData';

interface SiteHeaderProps {
  notifications: readonly StoreNotification[];
  unreadNotifications: number;
  activeOrdersCount: number;
  userDisplayName: string | null;
  isAdmin?: boolean;
  isDark: boolean;
  onToggleTheme: () => void;
  onMarkNotificationsRead: () => void;
  onOpenAccount: () => void;
  onOpenAdmin: () => void;
  onScrollTop: () => void;
}

/**
 * Clean non-sticky top navigation row:
 * - Far Right (RTL start): Red Power logo inside a crisp slanted parallelogram rectangle
 *   (flat horizontal top & bottom edges, zero blurry shadow).
 * - Far Left (RTL end): Dark Mode toggle + real Notifications bell (only when real
 *   notifications exist) + Login/Account button.
 */
export function SiteHeader({
  notifications,
  unreadNotifications,
  userDisplayName,
  isAdmin = false,
  isDark,
  onToggleTheme,
  onMarkNotificationsRead,
  onOpenAccount,
  onOpenAdmin,
  onScrollTop,
}: SiteHeaderProps) {
  const [notifOpen, setNotifOpen] = useState(false);
  const notifContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!notifOpen) return;
    const handleOutside = (event: MouseEvent) => {
      if (
        notifContainerRef.current &&
        !notifContainerRef.current.contains(event.target as Node)
      ) {
        setNotifOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setNotifOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [notifOpen]);

  const hasRealNotifications = notifications.length > 0;

  const toggleNotifications = () => {
    setNotifOpen((prev) => {
      const next = !prev;
      if (next && unreadNotifications > 0) {
        onMarkNotificationsRead();
      }
      return next;
    });
  };

  return (
    <div
      data-testid="top-page-controls"
      className="absolute top-0 right-0 left-0 z-30 w-full max-w-full overflow-x-clip text-[#14171F] dark:text-[#F2F4F8]"
    >
      <div className="flex h-15 w-full items-center justify-between gap-2 px-3 sm:h-[72px] sm:gap-3 sm:px-6 lg:px-8">
        {/* RIGHT EDGE (RTL Start): Sign-in / Create Account + Real Notifications + Dark Mode */}
        <div className="flex min-w-0 items-center gap-1.5 self-center sm:gap-2.5">
          {/* Account / Sign-in & Create Account Button */}
          <button
            type="button"
            onClick={onOpenAccount}
            data-testid="header-account-btn"
            aria-label={userDisplayName ? 'حسابي وطلباتي' : 'تسجيل دخول أو إنشاء حساب'}
            className="tap-press inline-flex min-h-[36px] max-w-[140px] shrink-0 items-center gap-1.5 rounded-xl border border-[#14171F]/12 bg-white/88 px-2.5 text-[11px] font-bold whitespace-nowrap text-[#14171F] shadow-2xs backdrop-blur-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14171F]/25 sm:min-h-[40px] sm:max-w-none sm:gap-2 sm:px-3.5 sm:text-[13px] dark:border-white/12 dark:bg-[#1A1F2B]/88 dark:text-[#F2F4F8]"
          >
            <CircleUserRound className="h-4 w-4 shrink-0 sm:h-[18px] sm:w-[18px]" strokeWidth={1.85} />
            <span className="truncate">
              {userDisplayName ? (
                userDisplayName.split(' ')[0]
              ) : (
                <>
                  <span className="hidden sm:inline">تسجيل دخول أو إنشاء حساب</span>
                  <span className="sm:hidden">حسابي / دخول</span>
                </>
              )}
            </span>
          </button>

          {/* Admin Quick Shortcut — Strictly visible only to verified Leader/Admin */}
          {isAdmin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              data-testid="header-admin-btn"
              aria-label="فتح لوحة الإدارة"
              className="tap-press inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-xl border border-[#8C0C10]/22 bg-[#8C0C10]/8 px-2.5 text-[11px] font-bold whitespace-nowrap text-[#8C0C10] backdrop-blur-md transition-colors hover:bg-[#8C0C10] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C0C10]/40 sm:min-h-[40px] sm:px-3 sm:text-[12.5px] dark:border-[#D6363F]/30 dark:bg-[#8C0C10]/20 dark:text-[#F28489] dark:hover:bg-[#8C0C10] dark:hover:text-white"
            >
              <Shield className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" strokeWidth={2.1} />
              <span className="hidden sm:inline">لوحة الإدارة</span>
            </button>
          )}

          {/* Real Notifications Bell — ONLY rendered when there are actual notifications */}
          {hasRealNotifications && (
            <div ref={notifContainerRef} className="relative">
              <button
                type="button"
                onClick={toggleNotifications}
                data-testid="header-notif-btn"
                aria-expanded={notifOpen}
                aria-label={`الإشعارات${unreadNotifications > 0 ? ` (${unreadNotifications} جديدة)` : ''}`}
                className="tap-press relative flex h-9 w-9 items-center justify-center rounded-xl border border-[#14171F]/12 bg-white/85 text-[#14171F] shadow-2xs backdrop-blur-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14171F]/25 sm:h-10 sm:w-10 dark:border-white/12 dark:bg-[#1A1F2B]/85 dark:text-[#F2F4F8]"
              >
                <Bell className="h-4 w-4 sm:h-[18px] sm:w-[18px]" strokeWidth={1.9} />
                {unreadNotifications > 0 && (
                  <span
                    aria-hidden="true"
                    className="btn-crimson-gradient tabular-nums absolute -top-1 -left-1 flex h-4.5 min-w-[18px] items-center justify-center rounded-full px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white dark:ring-[#141822]"
                  >
                    {unreadNotifications}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    key="notif-popover"
                    role="region"
                    aria-label="قائمة الإشعارات"
                    data-testid="header-notif-popover"
                    initial={{ opacity: 0, y: 8, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.97 }}
                    transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                    className="fixed inset-x-3 top-[74px] z-50 rounded-2xl border border-[#14171F]/10 bg-white/95 p-4 text-right text-[#14171F] shadow-[0_24px_54px_-16px_rgba(15,19,28,0.24)] backdrop-blur-2xl sm:absolute sm:inset-x-auto sm:top-12 sm:right-0 sm:w-[340px] dark:border-white/12 dark:bg-[#141822]/96 dark:text-[#F2F4F8]"
                  >
                    <div className="flex items-center justify-between border-b border-[#14171F]/8 pb-3 dark:border-white/10">
                      <div className="flex items-center gap-2">
                        <Bell className="h-4 w-4 text-[#14171F] dark:text-[#F2F4F8]" strokeWidth={2.1} />
                        <h3 className="font-display text-sm font-bold">
                          الإشعارات
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onMarkNotificationsRead();
                          setNotifOpen(false);
                        }}
                        className="tap-press inline-flex items-center gap-1 text-[11px] font-bold text-[#475061] dark:text-[#B4BCCB]"
                      >
                        <CheckCheck className="h-3.5 w-3.5" />
                        <span>تمت القراءة</span>
                      </button>
                    </div>

                    <div className="mt-3 space-y-2.5">
                      {notifications.map((item) => (
                        <div
                          key={item.id}
                          className="rounded-xl border border-[#14171F]/8 bg-[#F6F7FA] p-3 dark:border-white/10 dark:bg-[#1B202D]"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="font-display text-xs font-bold">
                              {item.titleAr}
                            </p>
                            <span className="shrink-0 text-[10px] font-semibold text-[#525D70] dark:text-[#848FA3]">
                              {item.timeAr}
                            </span>
                          </div>
                          <p className="mt-1 text-[11.5px] leading-relaxed text-[#475061] dark:text-[#B4BCCB]">
                            {item.bodyAr}
                          </p>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          {/* Dark / Light Mode Toggle */}
          <button
            type="button"
            onClick={onToggleTheme}
            data-testid="header-theme-toggle-btn"
            aria-label={isDark ? 'التبديل للوضع الفاتح' : 'التبديل للوضع الداكن'}
            className="tap-press flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#14171F]/12 bg-white/85 text-[#14171F] shadow-2xs backdrop-blur-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14171F]/25 sm:h-10 sm:w-10 dark:border-white/12 dark:bg-[#1A1F2B]/85 dark:text-[#F2F4F8]"
          >
            {isDark ? (
              <Sun className="h-4 w-4 sm:h-[18px] sm:w-[18px]" strokeWidth={1.9} />
            ) : (
              <Moon className="h-4 w-4 sm:h-[18px] sm:w-[18px]" strokeWidth={1.9} />
            )}
          </button>
        </div>

        {/* LEFT EDGE (RTL End): Slanted Parallelogram Logo Rectangle */}
        <button
          type="button"
          onClick={onScrollTop}
          data-testid="header-brand-center"
          aria-label="العودة لأعلى الصفحة — Red Power"
          className="tap-press inline-flex shrink-0 items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C0C10]"
        >
          <RedPowerRibbonLogo heightClass="h-4 sm:h-5.5 md:h-6" />
        </button>
      </div>
    </div>
  );
}
