'use client';

import { useEffect, useState } from 'react';
import { getDealReviewAvailability } from '@/lib/deal-review';

// An impression is permanent for this browser profile, not tied to a release or a login.
export const DEAL_REVIEW_NOTICE_KEY = 'dealcooker-deal-review-announced';

export function DealReviewNotice({ onOpenReview }: { onOpenReview: () => void }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const canShow = () => !signal.aborted && document.visibilityState === 'visible'
      && window.localStorage.getItem(DEAL_REVIEW_NOTICE_KEY) !== '1';
    const show = () => {
      if (!canShow()) return;
      window.localStorage.setItem(DEAL_REVIEW_NOTICE_KEY, '1');
      setVisible(true);
    };
    const checkAvailability = async () => {
      try {
        if (!canShow() || !await getDealReviewAvailability(signal)) return;
        // Serialize concurrent first visits in tabs that share this storage, where supported.
        if (navigator.locks) await navigator.locks.request(DEAL_REVIEW_NOTICE_KEY, { signal }, show);
        else show();
      } catch {
        // When storage or the status request fails, do not show a notice that may repeat or be false.
      }
    };
    let timer: number | undefined;
    const schedule = () => {
      window.clearTimeout(timer);
      if (document.visibilityState === 'visible') timer = window.setTimeout(checkAvailability, 700);
    };
    schedule();
    document.addEventListener('visibilitychange', schedule);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', schedule);
      controller.abort();
    };
  }, []);

  return (
    <>
      <span className="sr-only" aria-live="polite">{visible ? 'Deal Review is now available for free.' : ''}</span>
      {visible ? (
        <section aria-labelledby="deal-review-notice-title" className="deal-review-notice feedback-reminder-panel rounded-2xl p-4 shadow-soft">
          <div className="flex items-start justify-between gap-1">
            <div className="min-w-0">
              <h2 id="deal-review-notice-title" className="text-sm font-semibold">Deal Review is now available</h2>
              <p className="mt-1 text-sm text-muted">Get a free second opinion.</p>
            </div>
            <button
              type="button"
              aria-label="Dismiss Deal Review announcement"
              className="tap-feedback section-action section-action-utility -mr-2 -mt-2 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl focus-visible:ring-2 focus-visible:ring-[#fb8b23]"
              onClick={() => setVisible(false)}
            >
              <svg aria-hidden="true" viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round">
                <path d="m5.5 5.5 9 9m0-9-9 9" />
              </svg>
            </button>
          </div>
          <button
            type="button"
            className="tap-feedback mt-3 min-h-11 rounded-xl bg-[#ffad67] px-3 text-xs font-semibold text-[#2e1709] hover:bg-[#ffbd85] focus-visible:ring-2 focus-visible:ring-[#b34b00]"
            onClick={() => {
              setVisible(false);
              onOpenReview();
            }}
          >
            Request a review
          </button>
        </section>
      ) : null}
    </>
  );
}
