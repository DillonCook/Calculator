export function DealReviewMark({ idPrefix, className }: { idPrefix: string; className: string }) {
  const gradientId = `${idPrefix}-gradient`;
  const shapeId = `${idPrefix}-shape`;

  return (
    <>
      <span className="review-aura" aria-hidden="true" />
      <svg viewBox="0 0 20 20" className={`deal-review-icon ${className}`} fill="none" stroke="currentColor" strokeWidth="1.55" aria-hidden="true">
        <defs>
          <linearGradient id={gradientId} x1="3" y1="4" x2="17" y2="15" gradientUnits="userSpaceOnUse">
            <stop stopColor="#ffc079" />
            <stop offset="50%" stopColor="#a7ddff" />
            <stop offset="100%" stopColor="#dbacff" />
          </linearGradient>
          <g id={shapeId}>
            <path d="M4.5 5.25h7.25a2.75 2.75 0 0 1 2.75 2.75v6.25H7.25A2.75 2.75 0 0 1 4.5 11.5V5.25Z" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M7 8h5M7 10.5h3.25" strokeLinecap="round" />
            <path d="M13.25 4.25 14 2.75l.75 1.5 1.5.75-1.5.75L14 7.25l-.75-1.5-1.5-.75 1.5-.75Z" strokeLinecap="round" strokeLinejoin="round" />
            <path d="m12.75 14.25 2 2 3.25-4" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </defs>
        <use className="deal-review-icon-stroke-base" href={`#${shapeId}`} />
        <use className="deal-review-icon-stroke-gradient" href={`#${shapeId}`} stroke={`url(#${gradientId})`} />
        <g className="deal-review-icon-sparkles" fill="currentColor" stroke="none">
          <path className="deal-review-icon-spark ember" d="m1 0 .7 2.1 2 .7-2 .7L1 5.6l-.7-2.1-2-.7 2-.7Z" />
          <path className="deal-review-icon-spark ice" d="m20 2 .5 1.5 1.6.5-1.6.5L20 6l-.5-1.5L18 4l1.5-.5Z" />
          <path className="deal-review-icon-spark violet" d="m18 16 .6 1.8 1.8.6-1.8.6L18 21l-.6-2-1.8-.6 1.8-.6Z" />
        </g>
      </svg>
    </>
  );
}
