export const WEEKLY_PRACTICES = [
  { key: "oracao", label: "Oração", period: "manha" },
  { key: "afirmacao", label: "Afirmação Positiva", period: "manha" },
  { key: "gratidao", label: "Gratidão", period: "manha" },
  { key: "meditacao", label: "Meditação", period: "manha" },
  { key: "visualizacao", label: "Visualizações", period: "manha" },
  { key: "atividade", label: "Atividade Física", period: "manha" },
  { key: "cafeina", label: "Sem cafeína e álcool", period: "noite" },
  { key: "telas", label: "Desligar telas", period: "noite" },
  { key: "relaxamento", label: "Ritual de relaxamento", period: "noite" },
  { key: "diario", label: "Diário", period: "noite" },
  { key: "gratidao_noite", label: "Gratidão da noite", period: "noite" },
  { key: "leitura", label: "Leitura", period: "noite" },
  { key: "meditacao_sono", label: "Meditação para dormir", period: "noite" },
  { key: "ambiente_sono", label: "Ambiente do sono", period: "noite" },
] as const;

export type WeeklyPracticeKey = (typeof WEEKLY_PRACTICES)[number]["key"];
export type PracticePeriod = "manha" | "noite";

export interface PracticeLogRow {
  log_date: string;
  practice_key: string;
  completed: boolean;
}

export interface WeekPracticeMetric {
  key: WeeklyPracticeKey;
  label: string;
  period: PracticePeriod;
  done: number;
  rate: number;
}

export interface WeekMetric {
  weekStart: string;
  weekEnd: string;
  label: string;
  elapsedDays: number;
  totalDone: number;
  target: number;
  adherence: number;
  morningRate: number;
  nightRate: number;
  fullDays: number;
  activeDays: number;
  practices: WeekPracticeMetric[];
}

export interface WeeklySummary {
  title: string;
  overview: string;
  strengths: string[];
  attention: string[];
  nextStep: string;
}

export interface StoredWeeklySummary extends WeeklySummary {
  generatedAt: string;
}

export interface WeeklyTrendsResult {
  selectedWeekStart: string;
  currentWeekStart: string;
  current: WeekMetric;
  previous: WeekMetric | null;
  weeks: WeekMetric[];
  summary: StoredWeeklySummary | null;
  sourceHash: string;
}

const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 86_400_000;

export function isDateKey(value: unknown): value is string {
  if (typeof value !== "string" || !DATE_KEY.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function addDays(dateKey: string, days: number): string {
  const date = new Date(`${dateKey}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** Monday is the first day of the week, matching the Brazilian calendar. */
export function mondayOfWeek(dateKey: string): string {
  const date = new Date(`${dateKey}T00:00:00.000Z`);
  const daysSinceMonday = (date.getUTCDay() + 6) % 7;
  return addDays(dateKey, -daysSinceMonday);
}

function percent(done: number, target: number): number {
  return target > 0 ? Math.round((done / target) * 100) : 0;
}

function shortLabel(dateKey: string): string {
  const [, month, day] = dateKey.split("-");
  return `${day}/${month}`;
}

export function formatWeekRange(week: Pick<WeekMetric, "weekStart" | "weekEnd">): string {
  return `${shortLabel(week.weekStart)}–${shortLabel(week.weekEnd)}`;
}

export function buildWeeklyTrends(
  rows: PracticeLogRow[],
  today: string,
  requestedWeekStart?: string,
  weekCount = 8,
): { currentWeekStart: string; selectedWeekStart: string; current: WeekMetric; previous: WeekMetric | null; weeks: WeekMetric[] } {
  if (!isDateKey(today)) throw new Error("Data atual inválida");
  const currentWeekStart = mondayOfWeek(today);
  const selectedWeekStart = requestedWeekStart ? mondayOfWeek(requestedWeekStart) : currentWeekStart;
  if (selectedWeekStart > currentWeekStart) throw new Error("Não é possível analisar uma semana futura");
  if (selectedWeekStart < addDays(currentWeekStart, -7 * 51)) throw new Error("Selecione uma semana das últimas 52 semanas");

  const firstWeekStart = addDays(selectedWeekStart, -7 * (weekCount - 1));
  const selectedWeekEnd = addDays(selectedWeekStart, 6);
  const doneByDate = new Map<string, Set<WeeklyPracticeKey>>();
  const knownKeys = new Set<string>(WEEKLY_PRACTICES.map((practice) => practice.key));

  for (const row of rows) {
    if (!row.completed || !isDateKey(row.log_date) || row.log_date < firstWeekStart || row.log_date > selectedWeekEnd) continue;
    const normalizedKey = row.practice_key === "respiracao_sono" ? "meditacao_sono" : row.practice_key;
    if (!knownKeys.has(normalizedKey)) continue;
    const done = doneByDate.get(row.log_date) ?? new Set<WeeklyPracticeKey>();
    done.add(normalizedKey as WeeklyPracticeKey);
    doneByDate.set(row.log_date, done);
  }

  const weeks: WeekMetric[] = [];
  for (let index = 0; index < weekCount; index += 1) {
    const weekStart = addDays(firstWeekStart, index * 7);
    const weekEnd = addDays(weekStart, 6);
    const lastCountedDay = weekEnd < today ? weekEnd : today;
    const elapsedDays = lastCountedDay < weekStart
      ? 0
      : Math.round((new Date(`${lastCountedDay}T00:00:00.000Z`).getTime() - new Date(`${weekStart}T00:00:00.000Z`).getTime()) / DAY_MS) + 1;
    const counts = new Map<WeeklyPracticeKey, number>();
    let fullDays = 0;
    let activeDays = 0;
    let morningDone = 0;
    let nightDone = 0;

    for (let day = 0; day < elapsedDays; day += 1) {
      const dateKey = addDays(weekStart, day);
      const done = doneByDate.get(dateKey) ?? new Set<WeeklyPracticeKey>();
      if (done.size > 0) activeDays += 1;
      if (done.size === WEEKLY_PRACTICES.length) fullDays += 1;
      for (const practice of WEEKLY_PRACTICES) {
        if (!done.has(practice.key)) continue;
        counts.set(practice.key, (counts.get(practice.key) ?? 0) + 1);
        if (practice.period === "manha") morningDone += 1;
        else nightDone += 1;
      }
    }

    const practices = WEEKLY_PRACTICES.map((practice) => {
      const done = counts.get(practice.key) ?? 0;
      return { ...practice, done, rate: percent(done, elapsedDays) };
    });
    const totalDone = morningDone + nightDone;
    const morningTarget = elapsedDays * WEEKLY_PRACTICES.filter((practice) => practice.period === "manha").length;
    const nightTarget = elapsedDays * WEEKLY_PRACTICES.filter((practice) => practice.period === "noite").length;

    weeks.push({
      weekStart,
      weekEnd,
      label: shortLabel(weekStart),
      elapsedDays,
      totalDone,
      target: elapsedDays * WEEKLY_PRACTICES.length,
      adherence: percent(totalDone, elapsedDays * WEEKLY_PRACTICES.length),
      morningRate: percent(morningDone, morningTarget),
      nightRate: percent(nightDone, nightTarget),
      fullDays,
      activeDays,
      practices,
    });
  }

  return {
    currentWeekStart,
    selectedWeekStart,
    current: weeks[weeks.length - 1],
    previous: weeks[weeks.length - 2] ?? null,
    weeks,
  };
}
