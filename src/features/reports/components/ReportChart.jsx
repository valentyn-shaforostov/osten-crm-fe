import { useEffect, useRef, useState } from "react";
import { ReportEmptyState } from "./ReportTable";
// Dashboard uses CSS bars; this module also needs no chart dependency.
export function ReportChart({
  title,
  items = [],
  variant = "category",
  emptyMessage,
}) {
  const chartRef = useRef(null);
  const [chartWidth, setChartWidth] = useState(800);
  useEffect(() => {
    if (variant !== "daily" || !chartRef.current) return;
    const element = chartRef.current;
    const resize = () => setChartWidth(Math.max(220, element.clientWidth));
    resize();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", resize);
      return () => window.removeEventListener("resize", resize);
    }
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    return () => observer.disconnect();
  }, [variant, items.length]);
  const plotWidth = chartWidth - 68;
  const max = Math.max(
    1,
    ...items.map((x) =>
      variant === "signed"
        ? Math.abs(Number(x.value) || 0)
        : Number(x.value) || 0,
    ),
  );
  const label = `${title}: ${items.map((x) => `${x.label}: ${x.display}`).join("; ")}`;
  return (
    <section className="min-w-0 rounded-2xl border border-outline bg-surface p-4">
      <h2
        className={
          variant === "daily" ? "mb-2 text-sm font-bold" : "mb-4 font-bold"
        }
      >
        {title}
      </h2>
      {!items.length ? (
        emptyMessage ? (
          <p className="py-5 text-sm text-copy-muted">{emptyMessage}</p>
        ) : (
          <ReportEmptyState />
        )
      ) : variant === "daily" ? (
        <div
          ref={chartRef}
          className="overflow-x-auto"
          role="region"
          aria-label={title}
          tabIndex={0}
        >
          <svg
            className="h-[180px] min-w-[220px] w-full"
            viewBox={`0 0 ${chartWidth} 180`}
            role="img"
            aria-label={label}
          >
            <text x="0" y="14" fontSize="11" fill="#526469">
              год
            </text>
            {[0, 0.5, 1].map((ratio) => (
              <g key={ratio}>
                <line
                  x1="48"
                  x2={chartWidth - 20}
                  y1={125 - ratio * 105}
                  y2={125 - ratio * 105}
                  stroke="#e0e5df"
                />
                <text
                  x="40"
                  y={129 - ratio * 105}
                  textAnchor="end"
                  fontSize="11"
                  fill="#526469"
                >
                  {new Intl.NumberFormat("uk-UA", {
                    maximumFractionDigits: 2,
                  }).format(max * ratio)}
                </text>
              </g>
            ))}
            {items.length > 31 && (
              <polyline
                fill="none"
                stroke="#6f8b48"
                strokeWidth="2"
                points={items
                  .map(
                    (x, i) =>
                      `${48 + ((i + 0.5) / items.length) * plotWidth},${125 - ((Number(x.value) || 0) / max) * 105}`,
                  )
                  .join(" ")}
              />
            )}
            {items.map((x, i) => {
              const px = 48 + ((i + 0.5) / items.length) * plotWidth;
              const py = 125 - ((Number(x.value) || 0) / max) * 105;
              const tickCount = Math.max(2, Math.min(6, Math.floor(plotWidth / 65)));
              const tick = i % Math.ceil(items.length / tickCount) === 0;
              const barWidth = Math.min(24, (plotWidth / items.length) * 0.65);
              return (
                <g key={x.key}>
                  {items.length <= 31 ? (
                    <rect
                      x={px - barWidth / 2}
                      y={py}
                      width={barWidth}
                      rx="3"
                      height={125 - py}
                      fill="#9FBE73"
                    >
                      <title>
                        {x.label}: {x.display}
                      </title>
                    </rect>
                  ) : (
                    <circle cx={px} cy={py} r="2.5" fill="#6f8b48">
                      <title>
                        {x.label}: {x.display}
                      </title>
                    </circle>
                  )}
                  {tick && (
                    <text
                      x={px}
                      y="146"
                      textAnchor="middle"
                      fontSize="10"
                      fill="#526469"
                    >
                      {x.label}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
      ) : (
        <div
          className="max-h-96 space-y-3 overflow-y-auto pr-2"
          role="img"
          aria-label={label}
        >
          {items.map((x) => (
            <div key={x.key}>
              <div className="mb-1 flex justify-between gap-3 text-xs">
                <span className="break-words">{x.label}</span>
                <b className="shrink-0">{x.display}</b>
              </div>
              {variant === "signed" ? (
                <div
                  className="relative h-2 rounded bg-canvas-soft"
                  aria-hidden="true"
                >
                  <span className="absolute left-1/2 top-0 h-2 border-l border-ink/40" />
                  <div
                    className={`absolute h-2 rounded ${Number(x.value) < 0 ? "bg-ink/60" : "bg-lime-dark"}`}
                    style={{
                      width: `${(Math.abs(Number(x.value) || 0) / max) * 50}%`,
                      ...(Number(x.value) < 0
                        ? { right: "50%" }
                        : { left: "50%" }),
                    }}
                  />
                </div>
              ) : (
                <div className="h-2 rounded bg-canvas-soft" aria-hidden="true">
                  <div
                    className="h-full rounded bg-lime-dark"
                    style={{
                      width: `${(Math.max(0, Number(x.value) || 0) / max) * 100}%`,
                    }}
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
