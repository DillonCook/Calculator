'use client';

import { useEffect, useState } from 'react';
import { DealReviewMark } from '@/components/ui/deal-review-mark';
import { getDealReviewAvailability } from '@/lib/deal-review';

// Keep the original key: a visual update is not a new announcement.
const DEAL_REVIEW_NOTICE_KEY = 'dealcooker-deal-review-announced';
const NOTICE_DELAY_MS = 700;
const STATUS_TIMEOUT_MS = 5_000;

type NoticeStatus = 'pending' | 'visible' | 'done';

export function useDealReviewNotice(canShow: boolean) {
  const [status, setStatus] = useState<NoticeStatus>('pending');

  useEffect(() => {
    if (!canShow || status !== 'pending') return;
    const controller = new AbortController();
    const { signal } = controller;
    const isForeground = () => !signal.aborted && document.visibilityState === 'visible';
    const show = () => {
      if (!isForeground()) return;
      if (window.localStorage.getItem(DEAL_REVIEW_NOTICE_KEY) === '1') {
        setStatus('done');
        return;
      }
      window.localStorage.setItem(DEAL_REVIEW_NOTICE_KEY, '1');
      setStatus('visible');
    };
    let checking = false;
    let deadline: number | undefined;
    const checkAvailability = async () => {
      if (!isForeground() || checking) return;
      checking = true;
      try {
        if (window.localStorage.getItem(DEAL_REVIEW_NOTICE_KEY) === '1') {
          setStatus('done');
          return;
        }
        deadline = window.setTimeout(() => {
          controller.abort();
          setStatus('done');
        }, STATUS_TIMEOUT_MS);
        const enabled = await getDealReviewAvailability(signal);
        if (signal.aborted) return;
        if (!enabled) {
          setStatus('done');
          return;
        }
        // Serialize concurrent first visits in tabs that share this storage, where supported.
        if (navigator.locks) await navigator.locks.request(DEAL_REVIEW_NOTICE_KEY, { signal }, show);
        else show();
      } catch {
        // A failed check releases the feedback reminder without consuming the impression.
        if (!signal.aborted) setStatus('done');
      } finally {
        window.clearTimeout(deadline);
        checking = false;
      }
    };
    let timer: number | undefined;
    const schedule = () => {
      window.clearTimeout(timer);
      if (isForeground()) timer = window.setTimeout(checkAvailability, NOTICE_DELAY_MS);
    };
    schedule();
    document.addEventListener('visibilitychange', schedule);
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(deadline);
      document.removeEventListener('visibilitychange', schedule);
      controller.abort();
    };
  }, [canShow, status]);

  return {
    visible: canShow && status === 'visible',
    holdsFeedback: status !== 'done',
    dismiss: () => setStatus('done')
  };
}

export function DealReviewNotice({ visible, onDismiss, onOpenReview }: {
  visible: boolean;
  onDismiss: () => void;
  onOpenReview: () => void;
}) {
  return (
    <>
      <span className="sr-only" aria-live="polite">{visible ? 'Deal Review is now available for free.' : ''}</span>
      {visible ? (
        <section aria-labelledby="deal-review-notice-title" className="deal-review-notice feedback-reminder-panel rounded-2xl p-4 shadow-soft">
          <div className="flex items-start gap-3">
            <span className="deal-review-notice-mark" aria-hidden="true">
              <DealReviewMark idPrefix="announcement-review-icon" className="h-6 w-6" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 id="deal-review-notice-title" className="text-sm font-semibold">Deal Review is now available</h2>
              <p className="mt-1 text-sm text-muted">Get a free second opinion.</p>
            </div>
            <button
              type="button"
              aria-label="Dismiss Deal Review announcement"
              className="tap-feedback section-action section-action-utility -mr-2 -mt-2 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl focus-visible:ring-2 focus-visible:ring-[#fb8b23]"
              onClick={onDismiss}
            >
              <svg aria-hidden="true" viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round">
                <path d="m5.5 5.5 9 9m0-9-9 9" />
              </svg>
            </button>
          </div>
          <button
            type="button"
            className="tap-feedback mt-3 min-h-11 rounded-xl bg-[#ffad67] px-3 text-xs font-semibold text-[#2e1709] hover:bg-[#ffbd85] focus-visible:ring-2 focus-visible:ring-[#b34b00]"
            onClick={onOpenReview}
          >
            Request a review
          </button>
        </section>
      ) : null}
    </>
  );
}
