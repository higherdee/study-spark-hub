import { useEffect, useMemo, useState } from "react";
import { Flame } from "lucide-react";

const STORAGE_KEY = "syllaboss-study-week-v1";
const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

type WeekMap = Record<string, number>;

function dateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate(),
  ).padStart(2, "0")}`;
}

function readWeek(): WeekMap {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" ? (parsed as WeekMap) : {};
  } catch {
    return {};
  }
}

function useWeeklyStudyActivity(dailyMinutes: number) {
  const [week, setWeek] = useState<WeekMap>({});

  useEffect(() => {
    setWeek(readWeek());
  }, []);

  useEffect(() => {
    if (!Number.isFinite(dailyMinutes) || dailyMinutes <= 0) return;
    const key = dateKey(new Date());
    setWeek((previous) => {
      const nextValue = Math.max(previous[key] ?? 0, Math.round(dailyMinutes * 10) / 10);
      if (nextValue === previous[key]) return previous;
      const next = { ...previous, [key]: nextValue };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        /* keep the graph working when storage is unavailable */
      }
      return next;
    });
  }, [dailyMinutes]);

  return useMemo(() => {
    const today = new Date();
    const days = Array.from({ length: 7 }, (_, index) => {
      const date = new Date(today);
      date.setDate(today.getDate() - (6 - index));
      const key = dateKey(date);
      const value = Math.round((week[key] ?? 0) * 10) / 10;
      return {
        key,
        label: DAY_LABELS[date.getDay()]!,
        fullLabel: date.toLocaleDateString("en-GB", {
          weekday: "long",
          day: "numeric",
          month: "short",
        }),
        value,
        isToday: index === 6,
      };
    });
    const total = days.reduce((sum, day) => sum + day.value, 0);
    return { days, total, average: total / 7 };
  }, [week]);
}

function smoothLine(points: { x: number; y: number }[]) {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0]!.x} ${points[0]!.y}`;
  let path = `M ${points[0]!.x} ${points[0]!.y}`;
  for (let index = 0; index < points.length - 1; index += 1) {
    const p0 = points[index - 1] ?? points[index]!;
    const p1 = points[index]!;
    const p2 = points[index + 1]!;
    const p3 = points[index + 2] ?? p2;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    path += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2.x} ${p2.y}`;
  }
  return path;
}

export function StudyActivityGraph({
  dailyMinutes = 0,
  goalMinutes = 90,
  streak = 0,
}: {
  dailyMinutes?: number;
  goalMinutes?: number;
  streak?: number;
}) {
  const { days, total, average } = useWeeklyStudyActivity(dailyMinutes);
  const maxValue = Math.max(goalMinutes, ...days.map((day) => day.value), 30);
  const chart = { width: 320, height: 142, left: 16, right: 304, top: 14, bottom: 100 };

  const points = days.map((day, index) => {
    const x = chart.left + ((chart.right - chart.left) / (days.length - 1)) * index;
    const ratio = maxValue > 0 ? day.value / maxValue : 0;
    const y = chart.bottom - ratio * (chart.bottom - chart.top);
    return { x, y, day };
  });

  const linePath = smoothLine(points);
  const areaPath = `${linePath} L ${chart.right} ${chart.bottom} L ${chart.left} ${chart.bottom} Z`;
  const goalY =
    chart.bottom -
    (maxValue > 0 ? Math.min(1, goalMinutes / maxValue) : 0) * (chart.bottom - chart.top);
  const hasActivity = total > 0;
  const roundedTotal = Math.round(total);
  const today = days[6]!;

  return (
    <section className="native-study-graph" aria-labelledby="study-graph-title">
      <header className="native-study-graph-head">
        <div>
          <p className="native-eyebrow">Study rhythm</p>
          <h2 id="study-graph-title">This week</h2>
        </div>
        <span className="native-study-streak" title={`${streak} day streak`}>
          <Flame aria-hidden="true" />
          {streak} {streak === 1 ? "day" : "days"}
        </span>
      </header>

      <div className="native-study-graph-stats">
        <span>
          <strong>{roundedTotal}</strong> min this week
        </span>
        <span>
          <strong>{Math.round(average)}</strong> min average
        </span>
      </div>

      <div className="native-study-graph-canvas">
        <svg
          viewBox={`0 0 ${chart.width} ${chart.height}`}
          role="img"
          aria-label={`Weekly study activity: ${days
            .map((day) => `${day.label} ${Math.round(day.value)} minutes`)
            .join(", ")}. Today ${Math.round(today.value)} minutes.`}
        >
          <defs>
            <linearGradient id="study-activity-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--brand)" stopOpacity="0.32" />
              <stop offset="100%" stopColor="var(--brand)" stopOpacity="0.02" />
            </linearGradient>
            <linearGradient id="study-activity-stroke" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="var(--brand-deep)" />
              <stop offset="100%" stopColor="var(--brass)" />
            </linearGradient>
          </defs>

          {[0.25, 0.5, 0.75, 1].map((tick) => {
            const y = chart.bottom - tick * (chart.bottom - chart.top);
            return (
              <line
                key={tick}
                x1={chart.left}
                x2={chart.right}
                y1={y}
                y2={y}
                className="native-study-graph-gridline"
              />
            );
          })}

          {goalMinutes > 0 && (
            <g>
              <line
                x1={chart.left}
                x2={chart.right}
                y1={goalY}
                y2={goalY}
                className="native-study-graph-goal"
              />
              <text
                x={chart.left}
                y={Math.max(10, goalY - 4)}
                className="native-study-graph-goal-label"
              >
                {goalMinutes}m goal
              </text>
            </g>
          )}

          <path d={areaPath} className="native-study-graph-area" />
          <path d={linePath} className="native-study-graph-line" pathLength={1} />

          {points.map(({ x, y, day }) => (
            <g key={day.key}>
              {day.isToday && <circle cx={x} cy={y} r="8" className="native-study-graph-halo" />}
              <circle
                cx={x}
                cy={y}
                r={day.isToday ? 4.5 : 3}
                className={`native-study-graph-dot${day.isToday ? " is-today" : ""}`}
              >
                <title>
                  {day.fullLabel}: {Math.round(day.value)} minutes
                </title>
              </circle>
            </g>
          ))}
        </svg>

        <div className="native-study-graph-days" aria-hidden="true">
          {days.map((day) => (
            <span key={day.key} className={day.isToday ? "is-today" : undefined}>
              {day.label.slice(0, 1)}
            </span>
          ))}
        </div>
      </div>

      <p className="native-study-graph-note">
        {hasActivity
          ? `${Math.round(today.value)} minutes studied today. Keep the line moving.`
          : "Your focus time will grow here as you study. One session is enough to start."}
      </p>
    </section>
  );
}
