import { useEffect, useMemo, useState } from "react";
import { Flame } from "lucide-react";
import { cn } from "@/lib/utils";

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
  const today = days[6]!;
  const maxValue = Math.max(goalMinutes, ...days.map((day) => day.value), 30);
  const goalPct = Math.min(100, Math.max(12, (goalMinutes / maxValue) * 100));
  const todayPct = Math.min(100, Math.max(0, (today.value / Math.max(goalMinutes, 1)) * 100));
  const ringRadius = 19;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - todayPct / 100);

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

      <div className="native-study-summary">
        <div className="native-study-today">
          <span className="native-study-ring" aria-hidden="true">
            <svg viewBox="0 0 44 44">
              <circle cx="22" cy="22" r={ringRadius} className="native-study-ring-track" />
              <circle
                cx="22"
                cy="22"
                r={ringRadius}
                className="native-study-ring-value"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
              />
            </svg>
            <strong>{Math.round(today.value)}</strong>
          </span>
          <span>
            <small>Today</small>
            <strong>of {goalMinutes} min goal</strong>
          </span>
        </div>
        <div className="native-study-metric">
          <strong>{Math.round(total)}</strong>
          <small>min this week</small>
        </div>
        <div className="native-study-metric">
          <strong>{Math.round(average)}</strong>
          <small>daily average</small>
        </div>
      </div>

      <div className="native-study-chart">
        <div className="native-study-bars-area">
          <div className="native-study-goal-line" style={{ bottom: `${goalPct}%` }}>
            <span>{goalMinutes}m goal</span>
          </div>
          <div
            className="native-study-bars"
            role="img"
            aria-label={`Weekly study activity: ${days
              .map((day) => `${day.label} ${Math.round(day.value)} minutes`)
              .join(", ")}. Today ${Math.round(today.value)} minutes.`}
          >
            {days.map((day, index) => {
              const pct = Math.min(100, (day.value / maxValue) * 100);
              return (
                <div
                  key={day.key}
                  className={cn(
                    "native-study-bar-col",
                    day.isToday && "is-today",
                    day.value === 0 && "is-empty",
                  )}
                  title={`${day.fullLabel}: ${Math.round(day.value)} min`}
                >
                  <span
                    className="native-study-bar"
                    style={{
                      height: day.value > 0 ? `${Math.max(8, pct)}%` : undefined,
                      animationDelay: `${index * 55}ms`,
                    }}
                  >
                    {day.value > 0 && (
                      <i className="native-study-bar-tip">{Math.round(day.value)}m</i>
                    )}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
        <div className="native-study-days" aria-hidden="true">
          {days.map((day) => (
            <span key={day.key} className={day.isToday ? "is-today" : undefined}>
              {day.label.slice(0, 1)}
            </span>
          ))}
        </div>
      </div>

      <footer className="native-study-graph-foot">
        <span>
          {today.value > 0
            ? `${Math.round(todayPct)}% of today’s goal`
            : "Start a focus session to light this week up"}
        </span>
        <span className="native-study-foot-goal">Goal {goalMinutes}m</span>
      </footer>
    </section>
  );
}
