import { useEffect, useRef, useState, type FormEvent } from 'react';
import { CheckCircle2, Clock3, ExternalLink, ShieldCheck, Star } from 'lucide-react';
import type { AppUser } from '../lib/auth';
import {
  PUBG_GAME_ICON_ASSET,
  UC_600_ASSET,
  UC_8100_ASSET,
  type CustomerReview,
} from '../utils/storeData';
import { getResponsiveImageProps } from '../utils/responsiveImages';
import { createServerReview } from '../services/localApi';

interface ReviewsSectionProps {
  reviews?: readonly CustomerReview[];
  authUser?: AppUser | null;
  onSignInGoogle?: () => Promise<void>;
  onReviewCreated?: (review: CustomerReview) => void;
  onSectionVisible?: () => void;
}

const PACK_SUGGESTIONS = ['60 UC', '325 UC', '660 UC', '1,800 UC', 'Prime', 'Prime Plus'] as const;

export function ReviewsSection({
  reviews = [],
  authUser = null,
  onSignInGoogle,
  onReviewCreated,
  onSectionVisible,
}: ReviewsSectionProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const visibilityNotifiedRef = useRef(false);

  // Lazily trigger cloud review hydration only once the visitor scrolls near the Reviews section
  useEffect(() => {
    if (!onSectionVisible || visibilityNotifiedRef.current) return;
    const node = sectionRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          visibilityNotifiedRef.current = true;
          observer.disconnect();
          onSectionVisible();
        }
      },
      { rootMargin: '200px 0px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [onSectionVisible]);

  // Display strictly real cloud-submitted reviews (zero fake placeholder names)
  const displayReviews = reviews;
  const isShowingCloud = reviews.length > 0;

  const avgRating =
    displayReviews.length > 0
      ? (
          displayReviews.reduce((acc, r) => acc + r.rating, 0) / displayReviews.length
        ).toFixed(1)
      : '—';
  const avgMinutes =
    displayReviews.length > 0
      ? Math.round(
          displayReviews.reduce((acc, r) => acc + r.deliveryMinutes, 0) /
            displayReviews.length,
        )
      : 10;

  const [formOpen, setFormOpen] = useState(false);
  const [nameAr, setNameAr] = useState('');
  const [packAr, setPackAr] = useState<string>('660 UC');
  const [deliveryMinutes, setDeliveryMinutes] = useState('10');
  const [rating, setRating] = useState(5);
  const [commentAr, setCommentAr] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );

  const uc600Props = getResponsiveImageProps(UC_600_ASSET, '64px');
  const gameIconProps = getResponsiveImageProps(PUBG_GAME_ICON_ASSET, '28px');
  const uc8100Props = getResponsiveImageProps(UC_8100_ASSET, '40px');

  const handleToggleForm = () => {
    setFeedback(null);
    if (!formOpen && authUser?.displayName && !nameAr) {
      setNameAr(authUser.displayName.slice(0, 60));
    }
    setFormOpen((prev) => !prev);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!authUser || !authUser.emailVerified) {
      setFeedback({ type: 'error', text: 'يرجى تسجيل الدخول بحسابك لإضافة تقييمك.' });
      return;
    }
    if (nameAr.trim().length < 2) {
      setFeedback({ type: 'error', text: 'أدخل اسمك (حرفين على الأقل).' });
      return;
    }
    if (commentAr.trim().length < 8) {
      setFeedback({ type: 'error', text: 'اكتب تعليقاً واضحاً لا يقل عن 8 أحرف.' });
      return;
    }
    setSubmitting(true);
    setFeedback(null);
    const payload = {
      nameAr: nameAr.trim(),
      cityAr: 'مصر',
      packAr: packAr.trim() || '660 UC',
      deliveryMinutes: Math.max(1, Math.min(60, Number(deliveryMinutes) || 10)),
      commentAr: commentAr.trim(),
      rating,
    };
    try {
      if (authUser.provider === 'google' || authUser.provider === 'firebase') {
        const { createReviewInFirestore } = await import('../services/orderService');
        await createReviewInFirestore({
          authorUid: authUser.uid,
          ...payload,
        });
        onReviewCreated?.({
          id: `local-${Date.now()}`,
          authorUid: authUser.uid,
          ...payload,
          verifiedDateAr: 'الآن',
          source: 'cloud',
        });
      } else {
        const created = await createServerReview(payload);
        onReviewCreated?.(created);
      }
      setCommentAr('');
      setRating(5);
      setFormOpen(false);
      setFeedback({ type: 'success', text: 'شكراً لك! تم نشر تقييمك بنجاح.' });
    } catch {
      setFeedback({
        type: 'error',
        text: 'تعذر إرسال التقييم حالياً — تأكد من الاتصال وحاول مرة أخرى.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      ref={sectionRef}
      id="reviews-section"
      aria-labelledby="reviews-heading"
      className="rp-cv-section border-b border-[#14171F]/8 bg-[#F4F6F9] px-4 py-10 sm:px-6 sm:py-14 dark:border-white/8 dark:bg-[#0E1118]"
    >
      <div className="mx-auto max-w-6xl">
        {/* Centered Header & Monochrome Quantitative Proof Summary */}
        <div className="mx-auto flex max-w-2xl flex-col items-center text-center">
          <p className="text-xs font-bold text-[#14171F] dark:text-[#B4BCCB]">ثقة اللاعبين في مصر</p>
          <h2
            id="reviews-heading"
            className="font-display mt-1 text-2xl font-bold text-[#14171F] sm:text-[1.75rem] dark:text-[#F2F4F8]"
          >
            تقييمات عملاء Red Power
          </h2>

          <div className="mt-5 grid w-full max-w-md grid-cols-3 divide-x divide-x-reverse divide-[#14171F]/10 rounded-2xl border border-[#14171F]/10 bg-white px-2 py-3 text-center shadow-2xs dark:divide-white/10 dark:border-white/10 dark:bg-[#141822]">
            <div className="px-3">
              <p className="font-display tabular-nums text-base font-bold text-[#14171F] sm:text-lg dark:text-[#F2F4F8]">
                {avgRating} / 5
              </p>
              <p className="text-[11px] font-semibold text-[#1F2430] dark:text-[#A8B0BE]">التقييم العام</p>
            </div>
            <div className="px-3">
              <p className="font-display tabular-nums text-base font-bold text-[#14171F] sm:text-lg dark:text-[#F2F4F8]">
                {avgMinutes} د
              </p>
              <p className="text-[11px] font-semibold text-[#1F2430] dark:text-[#A8B0BE]">متوسط الشحن</p>
            </div>
            <div className="px-3">
              <p className="font-display tabular-nums text-base font-bold text-[#14171F] sm:text-lg dark:text-[#F2F4F8]">
                100%
              </p>
              <p className="text-[11px] font-semibold text-[#1F2430] dark:text-[#A8B0BE]">بالـ ID فقط</p>
            </div>
          </div>
        </div>

        {/* Review Cards (Real Customer Reviews Only) */}
        {displayReviews.length > 0 ? (
          <div className="mt-7 grid grid-cols-1 gap-4 md:grid-cols-3">
            {displayReviews.slice(0, 9).map((review) => (
              <article
                key={review.id}
                className="flex flex-col justify-between rounded-[22px] border border-[#14171F]/8 bg-white p-5 text-right shadow-2xs dark:border-white/10 dark:bg-[#141822]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div
                      role="img"
                      aria-label={`تقييم ${review.rating} من 5`}
                      className="flex items-center gap-0.5 text-[#C6932B]"
                    >
                      {Array.from({ length: review.rating }).map((_, idx) => (
                        <Star
                          key={idx}
                          aria-hidden="true"
                          className="h-3.5 w-3.5 fill-current"
                          strokeWidth={1.5}
                        />
                      ))}
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#9A6E1B] dark:text-[#DFB962]">
                      <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5 text-[#C6932B]" strokeWidth={2.2} />
                      {review.verifiedDateAr}
                    </span>
                  </div>

                  <p className="mt-3.5 text-sm leading-[1.75] font-medium text-[#14171F] dark:text-[#E5E9F0]">
                    «{review.commentAr}»
                  </p>
                </div>

                <div className="mt-5 flex items-end justify-between gap-3 border-t border-[#14171F]/8 pt-3.5 text-xs dark:border-white/10">
                  <div>
                    <p className="font-display text-sm font-bold text-[#14171F] dark:text-[#F2F4F8]">
                      {review.nameAr}
                    </p>
                    <p className="mt-0.5 text-[#3B4454] dark:text-[#A8B0BE]">{review.packAr}</p>
                  </div>
                  <span className="inline-flex items-center gap-1 font-bold text-[#14171F] tabular-nums dark:text-[#F2F4F8]">
                    <Clock3 aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2.2} />
                    {review.deliveryMinutes} دقيقة
                  </span>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="mx-auto mt-7 max-w-2xl rounded-[22px] border border-[#14171F]/8 bg-white px-6 py-7 text-center shadow-2xs dark:border-white/10 dark:bg-[#141822]">
            <p className="font-display text-sm font-bold text-[#14171F] dark:text-[#F2F4F8]">
              نعرض هنا التقييمات الحقيقية فقط من عملاء Red Power المسجلين بحساب Google
            </p>
            <p className="mt-1.5 text-xs text-[#475061] dark:text-[#A8B0BE]">
              لو شحنت معنا مؤخراً، شارك تجربتك الصادقة بالأسفل لمساعدة اللاعبين الآخرين في مصر.
            </p>
          </div>
        )}

        {/* Share Your Review Featured Banner */}
        <div className="mt-8 flex flex-col items-center gap-4">
          {onSignInGoogle && (
            <div className="relative flex w-full max-w-2xl flex-col items-center justify-between gap-4 overflow-hidden rounded-[24px] border border-[#14171F]/10 bg-white px-6 py-5 text-center shadow-[0_14px_32px_-22px_rgba(15,19,28,0.2)] sm:flex-row sm:text-right dark:border-white/10 dark:bg-[#141822]">
              <div className="flex flex-col items-center gap-3.5 sm:flex-row">
                {/* Crisp Real PUBG WebP Collage */}
                <div className="relative flex h-16 w-20 shrink-0 items-center justify-center">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-1 rounded-full bg-[radial-gradient(circle,rgba(198,147,43,0.24)_0%,transparent_72%)] blur-md"
                  />
                  <img
                    {...uc600Props}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    decoding="async"
                    className="relative z-10 h-14 w-auto object-contain drop-shadow-[0_10px_14px_rgba(15,19,28,0.24)]"
                  />
                  <img
                    {...gameIconProps}
                    alt="PUBG Mobile"
                    loading="lazy"
                    decoding="async"
                    className="absolute right-0 bottom-0 z-20 h-7 w-7 rounded-lg object-cover shadow-md ring-2 ring-white dark:ring-[#141822]"
                  />
                  <img
                    {...uc8100Props}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    decoding="async"
                    className="absolute -top-1 left-0 z-0 h-8 w-auto -rotate-12 object-contain opacity-90 drop-shadow"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-center gap-1.5 sm:justify-start">
                    <h3 className="font-display text-base font-extrabold text-[#14171F] sm:text-lg dark:text-[#F2F4F8]">
                      شاركنا تقييمك
                    </h3>
                    <div aria-hidden="true" className="flex items-center gap-0.5 text-[#C6932B]">
                      <Star className="h-3.5 w-3.5 fill-current" strokeWidth={1.5} />
                      <Star className="h-3.5 w-3.5 fill-current" strokeWidth={1.5} />
                      <Star className="h-3.5 w-3.5 fill-current" strokeWidth={1.5} />
                    </div>
                  </div>
                  <p className="mt-0.5 text-xs font-medium text-[#475061] dark:text-[#A8B0BE]">
                    جرّبت الشحن من Red Power؟ قيّم سرعة التنفيذ والتعامل وساعد اللاعبين في مصر.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleToggleForm}
                data-testid="toggle-review-form-btn"
                className="tap-press btn-crimson-gradient inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl px-5 text-xs font-bold text-white whitespace-nowrap shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C0C10] focus-visible:ring-offset-2 sm:text-sm"
              >
                <Star aria-hidden="true" className="h-4 w-4 fill-current text-[#DFB962]" strokeWidth={1.8} />
                <span>{formOpen ? 'إغلاق نموذج التقييم' : 'اكتب تقييمك الآن'}</span>
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-medium text-[#475061] dark:text-[#A8B0BE]">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck aria-hidden="true" className="h-4 w-4 text-[#14171F] dark:text-[#F2F4F8]" strokeWidth={2.1} />
              <span>
                {isShowingCloud
                  ? `${reviews.length} تقييم حقيقي من عملاء Red Power المسجلين`
                  : 'جميع التقييمات تُنشر حصراً عبر حسابات Google الموثّقة'}
              </span>
            </span>
            <a
              href="https://www.trustpilot.com/review/redpowe.app"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-full border border-[#14171F]/12 bg-white px-3 py-1 text-[11px] font-bold text-[#14171F] transition hover:border-[#15803D] hover:text-[#15803D] dark:border-white/12 dark:bg-[#141822] dark:text-[#F2F4F8]"
            >
              <span>قيّمنا أيضاً على Trustpilot</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>

          {feedback && (
            <p
              role={feedback.type === 'error' ? 'alert' : 'status'}
              className="rounded-xl border border-[#14171F]/14 bg-white px-4 py-2 text-xs font-bold text-[#14171F] dark:border-white/14 dark:bg-[#141822] dark:text-[#F2F4F8]"
            >
              {feedback.text}
            </p>
          )}

          {formOpen && (
            <div className="mt-2 w-full max-w-2xl rounded-[22px] border border-[#14171F]/10 bg-white p-5 text-right shadow-sm dark:border-white/10 dark:bg-[#141822]">
              {!authUser || !authUser.emailVerified ? (
                <div className="flex flex-col items-center justify-between gap-3 text-center sm:flex-row sm:text-right">
                  <p className="text-xs font-bold text-[#1F2430] dark:text-[#B4BCCB]">
                    سجّل دخولك بحساب Google الموثّق لإضافة تقييمك على المتجر.
                  </p>
                  {onSignInGoogle && (
                    <button
                      type="button"
                      onClick={() => void onSignInGoogle()}
                      className="tap-press inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#14171F] px-4 text-xs font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C0C10] dark:bg-white dark:text-[#14171F]"
                    >
                      دخول بحساب Google
                    </button>
                  )}
                </div>
              ) : (
                <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor="review-name-input" className="block text-xs font-bold text-[#14171F] dark:text-[#F2F4F8]">
                        الاسم
                      </label>
                      <input
                        id="review-name-input"
                        type="text"
                        value={nameAr}
                        onChange={(e) => setNameAr(e.target.value)}
                        maxLength={60}
                        placeholder="أحمد محمد"
                        className="mt-1 min-h-[44px] w-full rounded-xl border border-[#14171F]/14 bg-[#F7F8FA] px-3 text-xs font-semibold text-[#14171F] focus-visible:border-[#14171F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C0C10]/30 dark:border-white/14 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
                      />
                    </div>
                    <div>
                      <label htmlFor="review-pack-select" className="block text-xs font-bold text-[#14171F] dark:text-[#F2F4F8]">
                        الباقة
                      </label>
                      <select
                        id="review-pack-select"
                        value={packAr}
                        onChange={(e) => setPackAr(e.target.value)}
                        className="mt-1 min-h-[44px] w-full rounded-xl border border-[#14171F]/14 bg-[#F7F8FA] px-3 text-xs font-semibold text-[#14171F] focus-visible:border-[#14171F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C0C10]/30 dark:border-white/14 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
                      >
                        {PACK_SUGGESTIONS.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <span className="block text-xs font-bold text-[#14171F] dark:text-[#F2F4F8]">
                        التقييم
                      </span>
                      <div className="mt-1 flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((starVal) => (
                          <button
                            key={starVal}
                            type="button"
                            onClick={() => setRating(starVal)}
                            aria-label={`${starVal} نجوم`}
                            aria-pressed={starVal <= rating}
                            className="tap-press flex h-11 w-11 items-center justify-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C0C10]"
                          >
                            <Star
                              aria-hidden="true"
                              className={`h-5 w-5 ${
                                starVal <= rating
                                  ? 'fill-[#C6932B] text-[#C6932B]'
                                  : 'text-[#CBD5E1] dark:text-white/25'
                              }`}
                              strokeWidth={1.6}
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label htmlFor="review-minutes-input" className="block text-xs font-bold text-[#14171F] dark:text-[#F2F4F8]">
                        مدة الشحن (بالدقائق)
                      </label>
                      <input
                        id="review-minutes-input"
                        type="number"
                        min={1}
                        max={60}
                        value={deliveryMinutes}
                        onChange={(e) => setDeliveryMinutes(e.target.value)}
                        className="font-mono-num mt-1 min-h-[44px] w-full rounded-xl border border-[#14171F]/14 bg-[#F7F8FA] px-3 text-left text-xs font-semibold text-[#14171F] focus-visible:border-[#14171F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C0C10]/30 dark:border-white/14 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="review-comment-input" className="block text-xs font-bold text-[#14171F] dark:text-[#F2F4F8]">
                      تعليقك
                    </label>
                    <textarea
                      id="review-comment-input"
                      rows={3}
                      maxLength={280}
                      value={commentAr}
                      onChange={(e) => setCommentAr(e.target.value)}
                      placeholder="احكي تجربتك في سرعة الشحن والتعامل..."
                      className="mt-1 w-full rounded-xl border border-[#14171F]/14 bg-[#F7F8FA] px-3 py-2.5 text-xs font-medium text-[#14171F] focus-visible:border-[#14171F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C0C10]/30 dark:border-white/14 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="tap-press btn-crimson-gradient inline-flex min-h-[44px] w-full items-center justify-center rounded-xl px-5 text-xs font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C0C10] disabled:opacity-60"
                  >
                    {submitting ? 'جاري النشر...' : 'نشر التقييم'}
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
