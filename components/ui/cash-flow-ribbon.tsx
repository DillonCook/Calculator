import { useId, useMemo } from 'react';

export function CashFlowRibbon({ series }: { series: number[] }) {
  const id = useId();
  const positive = `${id}-gain`;
  const negative = `${id}-loss`;
  const bars = useMemo(() => {
    if (!series.length) return [];

    const chartTop = 6;
    const chartBottom = 34;
    const chartHeight = chartBottom - chartTop;
    const barCount = series.length;

    const maxPositive = Math.max(...series.filter((value) => value > 0), 0);
    const maxNegativeAbs = Math.max(...series.filter((value) => value < 0).map((value) => Math.abs(value)), 0);

    const targetBaseWidth = barCount >= 28 ? 1.4 : barCount > 18 ? 1.85 : barCount > 12 ? 2.35 : 2.8;
    const naturalGap = Math.max((100 - barCount * targetBaseWidth) / (barCount + 1), 0.12);
    const gap = Math.max(naturalGap * 0.42, 0.1);
    const barWidth = Math.max((100 - gap * (barCount + 1)) / barCount, 0.95);

    return series.map((value, index) => {
      const x = gap + index * (barWidth + gap);
      const denominator = value < 0 ? Math.max(maxNegativeAbs, 1) : Math.max(maxPositive, 1);
      const normalized = Math.min(Math.abs(value) / denominator, 1);
      const emphasized = Math.pow(normalized, 0.72);
      const height = Math.max(emphasized * chartHeight, 0.7);

      return {
        delay: index * Math.min(16, 120 / Math.max(1, barCount - 1)),
        x,
        y: chartBottom - height,
        width: barWidth,
        height,
        isNegative: value < 0
      };
    });
  }, [series]);
  // Replay only the decorative layer, even when normalized heights happen to match.
  const wave = series.map(value => value.toFixed(2)).join('|');

  return (
    <svg
      viewBox="0 0 100 40"
      className="cashflow-ribbon-mask absolute inset-x-0 bottom-0 h-[42%] w-full"
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id={positive} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2ED6FF" stopOpacity="0.72" />
          <stop offset="58%" stopColor="#028FEA" stopOpacity="0.36" />
          <stop offset="100%" stopColor="#063C74" stopOpacity="0.1" />
        </linearGradient>
        <linearGradient id={negative} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FF9A1F" stopOpacity="0.76" />
          <stop offset="58%" stopColor="#F97316" stopOpacity="0.38" />
          <stop offset="100%" stopColor="#6B2404" stopOpacity="0.1" />
        </linearGradient>
      </defs>
      <g key={wave}>
        {bars.map((bar, index) => (
          <rect key={index} className="cashflow-ribbon-bar"
            x={bar.x} y={bar.y} width={bar.width} height={bar.height} rx={bar.width / 2}
            fill={`url(#${bar.isNegative ? negative : positive})`} opacity={0.66}
            style={{ animationDelay: `${bar.delay}ms` }} />
        ))}
      </g>
    </svg>
  );
}
