import { MessageCircle } from 'lucide-react';
import { RedPowerLogoMark } from './RedPowerLogo';
import { EgyptWalletsMarks, InstaPayLogoMark } from './PaymentLogosStrip';
import { buildWhatsAppUrl, type PolicyKey } from '../utils/storeData';

interface StoreFooterProps {
  whatsappNumber?: string;
  onStartTopUp: () => void;
  onOpenTrack: () => void;
  onOpenAccount: () => void;
  onOpenPolicy: (key: PolicyKey) => void;
}

export function StoreFooter({
  whatsappNumber = '',
  onStartTopUp,
  onOpenTrack,
  onOpenAccount,
  onOpenPolicy,
}: StoreFooterProps) {
  const waUrl = buildWhatsAppUrl(
    whatsappNumber,
    'مرحباً Red Power، لدي استفسار بخصوص الشحن.',
  );
  return (
    <footer
      id="store-footer"
      className="rp-cv-section bg-[#111318] px-4 pt-10 pb-8 text-white sm:px-6 sm:pt-12"
    >
      <div className="mx-auto max-w-6xl">
        {/* Clean Responsive Footer: Brand Logo + Compact 2-Col Links Side-by-Side on Mobile */}
        <div className="grid grid-cols-2 gap-x-6 gap-y-8 text-right md:grid-cols-12 md:gap-9">
          {/* Column 1: Original Unaltered Red Power Logo + Egyptian Payment Logos */}
          <div className="col-span-2 flex flex-col items-center text-center md:col-span-5 md:items-start md:text-right">
            <div className="inline-flex items-center">
              <RedPowerLogoMark variant="dark" heightClass="h-8 sm:h-9" priority={false} />
            </div>
            <p className="mt-3 max-w-sm text-xs leading-relaxed text-[#A3ACBC] sm:text-sm">
              متجر مصري متخصص في شحن شدات ببجي موبايل وعضويات Prime والرويال باس عبر رقم الـ ID فقط بأمان وسرعة ومتابعة فورية لطلبك.
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2 md:justify-start">
              <InstaPayLogoMark compact />
              <EgyptWalletsMarks compact />
            </div>
            {waUrl && (
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="tap-press mt-4 inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
              >
                <MessageCircle aria-hidden="true" className="h-4 w-4" strokeWidth={2.2} />
                <span>تواصل عبر واتساب</span>
              </a>
            )}
          </div>

          {/* Column 2: Quick Navigation */}
          <div className="col-span-1 border-t border-white/10 pt-6 md:col-span-3 md:border-t-0 md:pt-0">
            <h3 className="font-display text-xs font-bold tracking-wide text-white sm:text-sm">
              أقسام المتجر
            </h3>
            <ul className="mt-3.5 space-y-2.5 text-xs font-medium text-[#A3ACBC] sm:text-sm">
              <li>
                <button
                  type="button"
                  onClick={onStartTopUp}
                  className="tap-press rounded-md text-right font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                >
                  اشحن شداتك الآن
                </button>
              </li>
              <li>
                <a
                  href="#how-it-works"
                  className="tap-press inline-block rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                >
                  خطوات الشحن
                </a>
              </li>
              <li>
                <a
                  href="#payment-section"
                  className="tap-press inline-block rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                >
                  طرق الدفع في مصر
                </a>
              </li>
              <li>
                <a
                  href="#reviews-section"
                  className="tap-press inline-block rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                >
                  تقييمات العملاء
                </a>
              </li>
              <li>
                <a
                  href="#faq-section"
                  className="tap-press inline-block rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                >
                  الأسئلة الشائعة
                </a>
              </li>
            </ul>
          </div>

          {/* Column 3: Account, Admin & Legal Policies */}
          <div className="col-span-1 border-t border-white/10 pt-6 md:col-span-4 md:border-t-0 md:pt-0">
            <h3 className="font-display text-xs font-bold tracking-wide text-white sm:text-sm">
              حسابي والسياسات
            </h3>
            <ul className="mt-3.5 space-y-2.5 text-xs font-medium text-[#A3ACBC] sm:text-sm">
              <li>
                <button
                  type="button"
                  onClick={onOpenTrack}
                  className="tap-press rounded-md text-right font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                >
                  متابعة حالة الطلب
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenAccount}
                  className="tap-press rounded-md text-right font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                >
                  حسابي وطلباتي
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenPolicy('refund')}
                  className="tap-press rounded-md text-right focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                >
                  سياسة الاسترجاع
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenPolicy('terms')}
                  className="tap-press rounded-md text-right focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                >
                  الشروط والأحكام
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenPolicy('privacy')}
                  className="tap-press rounded-md text-right focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                >
                  سياسة الخصوصية
                </button>
              </li>
            </ul>
          </div>
        </div>

        {/* Clean Bottom Legal Row */}
        <div className="mt-8 flex flex-col items-center justify-between gap-1.5 border-t border-white/10 pt-5 text-center text-[11px] font-medium text-[#8B95A7] sm:mt-10 sm:flex-row sm:text-xs">
          <p>© 2026 Red Power Egypt. جميع الحقوق محفوظة.</p>
          <p>متجر مستقل لشحن الألعاب الرقمية داخل جمهورية مصر العربية</p>
        </div>
      </div>
    </footer>
  );
}
