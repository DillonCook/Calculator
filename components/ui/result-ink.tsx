/** Replay the ink, not its card or controls. The exact formatted value is always in the DOM. */
export function ResultInk({ children }: { children: string }) {
  return <span key={children} className="result-ink">{children}</span>;
}
