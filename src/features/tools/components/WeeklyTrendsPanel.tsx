import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Lightbulb,
  Loader2,
  Sparkles,
  Sun,
  Moon,
  Target,
  TrendingUp,
} from "lucide-react";
import {
  Bar,
  Cell,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Button } from "@/components/ui/button";
import { supabase, SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/externalSupabase";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";
import { useLocalDay } from "../hooks/useLocalDay";
import {
  formatWeekRange,
  type WeekMetric,
  type WeeklyTrendsResult,
} from "../lib/weeklyTrends";

const FUNCTION_URL = `${SUPABASE_URL}/functions/v1/weekly-trends`;

type Action = "trends" | "summarize";

export function WeeklyTrendsPanel() {
  const { user } = useAuth();
  const today = useLocalDay();
  const [data, setData] = useState<WeeklyTrendsResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");
  const selectedWeekRef = useRef<string | undefined>(undefined);

  const request = useCallback(async (action: Action, weekStart?: string) => {
    if (!user) throw new Error("Entre para ver suas tendências.");
    const { data: sessionData } = await supabase.auth.getSession();
    if (!sessionData.session) throw new Error("Sua sessão expirou. Entre novamente.");
    const response = await fetch(FUNCTION_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${sessionData.session.access_token}`,
        apikey: SUPABASE_ANON_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ action, today, weekStart }),
    });
    const payload = await response.json().catch(() => null) as WeeklyTrendsResult | { error?: string } | null;
    if (!response.ok) throw new Error(payload && "error" in payload ? payload.error : "Não foi possível carregar o painel.");
    return payload as WeeklyTrendsResult;
  }, [today, user]);

  const loadTrends = useCallback(async (weekStart?: string) => {
    if (!user) { setData(null); setLoading(false); return; }
    setLoading(true);
    setError("");
    try {
      setData(await request("trends", weekStart));
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Não foi possível carregar o painel.");
    } finally {
      setLoading(false);
    }
  }, [request, user]);

  useEffect(() => {
    selectedWeekRef.current = data?.selectedWeekStart;
  }, [data?.selectedWeekStart]);

  useEffect(() => {
    void loadTrends();
    const refresh = () => { void loadTrends(selectedWeekRef.current); };
    window.addEventListener("practice-logs-changed", refresh);
    return () => window.removeEventListener("practice-logs-changed", refresh);
  }, [loadTrends]);

  const generate = async () => {
    if (!data) return;
    setGenerating(true);
    setError("");
    try {
      setData(await request("summarize", data.selectedWeekStart));
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Não foi possível gerar o resumo.");
    } finally {
      setGenerating(false);
    }
  };

  const chartData = useMemo(() => data?.weeks.map((week, index, weeks) => {
    const window = weeks.slice(Math.max(0, index - 2), index + 1);
    return {
      ...week,
      average: Math.round(window.reduce((sum, item) => sum + item.adherence, 0) / window.length),
    };
  }) ?? [], [data]);

  const delta = data?.current && data.previous
    ? data.current.adherence - data.previous.adherence
    : 0;
  const selectedIsCurrent = data?.selectedWeekStart === data?.currentWeekStart;
  const summary = data?.summary;
  const selectedIndex = data?.weeks.findIndex((week) => week.weekStart === data.selectedWeekStart) ?? -1;

  return (
    <section className="min-w-0" aria-label="Tendências semanais" aria-busy={loading}>
      <div className="border-b border-border pb-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="mb-2 flex items-center gap-2">
              <span className="shrink-0 rounded-lg bg-primary p-2 text-primary-foreground">
                <TrendingUp className="h-5 w-5" />
              </span>
              <h3 className="font-display text-2xl leading-snug tracking-normal text-foreground sm:text-3xl">Tendências semanais</h3>
            </div>
            <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
              Sua constância, semana após semana.
            </p>
          </div>
          {data && !selectedIsCurrent && (
            <Button type="button" variant="outline" size="sm" onClick={() => void loadTrends()} disabled={loading}>
              Semana atual
            </Button>
          )}
        </div>
      </div>

      <div className="space-y-7 pt-5">
        {loading && !data ? (
          <div className="flex min-h-56 items-center justify-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" /> Organizando seus registros...
          </div>
        ) : error && !data ? (
          <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-4">
            <p className="text-sm text-verde-profundo">{error}</p>
            <Button className="mt-3" type="button" variant="outline" size="sm" onClick={() => void loadTrends()}>Tentar novamente</Button>
          </div>
        ) : data ? (
          <>
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="mb-1 text-xs font-medium text-muted-foreground">{selectedIsCurrent ? "Semana em andamento" : "Semana selecionada"}</p>
                <div className="flex items-center gap-2 text-sm text-foreground">
                  <CalendarDays className="h-4 w-4 shrink-0" />
                  <span className="font-semibold">{formatWeekRange(data.current)}</span>
                </div>
              </div>
              <div className="flex shrink-0 gap-1">
                <Button variant="outline" size="icon" className="h-11 w-11" aria-label="Semana anterior" title="Semana anterior" disabled={loading || selectedIndex <= 0} onClick={() => { const week = data.weeks[selectedIndex - 1]; if (week) void loadTrends(week.weekStart); }}><ChevronLeft className="h-4 w-4" /></Button>
                <Button variant="outline" size="icon" className="h-11 w-11" aria-label="Semana seguinte" title="Semana seguinte" disabled={loading || selectedIndex < 0 || selectedIndex >= data.weeks.length - 1} onClick={() => { const week = data.weeks[selectedIndex + 1]; if (week) void loadTrends(week.weekStart); }}><ChevronRight className="h-4 w-4" /></Button>
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] sm:items-center">
              <div className="border-l-4 border-accent pl-4">
                <p className="text-sm font-medium text-muted-foreground">Cumprimento da semana</p>
                <p className="my-2 text-5xl font-semibold leading-none tabular-nums text-foreground">{data.current.adherence}<span className="ml-1 text-2xl text-muted-foreground">%</span></p>
                {data.previous ? (
                  <p className={cn("flex items-center gap-1 text-sm font-semibold", delta < 0 ? "text-destructive" : "text-foreground")}>
                    {delta < 0 ? <ArrowDownRight className="h-4 w-4 shrink-0" /> : <ArrowUpRight className="h-4 w-4 shrink-0" />}
                    {delta > 0 ? "+" : ""}{delta} pontos percentuais
                  </p>
                ) : <p className="text-sm text-muted-foreground">Primeira semana do período</p>}
                {data.previous && <p className="mt-1 text-xs text-muted-foreground">Semana anterior: {data.previous.adherence}%</p>}
                <p className="mt-3 text-xs text-muted-foreground">{data.current.elapsedDays} {data.current.elapsedDays === 1 ? "dia contado" : "dias contados"}</p>
              </div>
              <div className="grid grid-cols-3 gap-2 border-y border-border py-4 sm:gap-4">
                <div className="min-w-0">
                  <CheckCircle2 className="mb-2 h-4 w-4 text-muted-foreground" />
                  <p className="text-xs text-muted-foreground">Concluídas</p>
                  <p className="mt-1 text-xl font-semibold tabular-nums text-foreground sm:text-2xl">{data.current.totalDone}</p>
                  <p className="text-xs text-muted-foreground">de {data.current.target}</p>
                </div>
                <div className="min-w-0 border-l border-border pl-3">
                  <Sun className="mb-2 h-4 w-4 text-muted-foreground" />
                  <p className="text-xs text-muted-foreground">Manhã</p>
                  <p className="mt-1 text-xl font-semibold tabular-nums text-foreground sm:text-2xl">{data.current.morningRate}%</p>
                </div>
                <div className="min-w-0 border-l border-border pl-3">
                  <Moon className="mb-2 h-4 w-4 text-muted-foreground" />
                  <p className="text-xs text-muted-foreground">Noite</p>
                  <p className="mt-1 text-xl font-semibold tabular-nums text-foreground sm:text-2xl">{data.current.nightRate}%</p>
                </div>
              </div>
            </div>

            <div>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h4 className="font-body font-semibold tracking-normal text-foreground">Evolução em 8 semanas</h4>
                <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-primary" />Cumprimento</span>
                  <span className="flex items-center gap-1.5"><span className="h-0.5 w-4 bg-accent" />Média de 3 semanas</span>
                </div>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart
                    data={chartData}
                    margin={{ top: 8, right: 8, left: -22, bottom: 0 }}
                    onClick={(state: { activePayload?: Array<{ payload?: WeekMetric }> }) => {
                      const week = state?.activePayload?.[0]?.payload;
                      if (week?.weekStart && week.weekStart !== data.selectedWeekStart) void loadTrends(week.weekStart);
                    }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                    <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                    <Tooltip
                      contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }}
                      formatter={(value: number, name: string) => [`${value}%`, name]}
                      labelFormatter={(_label, payload) => {
                        const week = payload?.[0]?.payload as WeekMetric | undefined;
                        return week ? formatWeekRange(week) : "";
                      }}
                    />
                    <Bar dataKey="adherence" name="Cumprimento" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} cursor="pointer" maxBarSize={42}>
                      {chartData.map((week) => <Cell key={week.weekStart} fill="hsl(var(--primary))" fillOpacity={week.weekStart === data.selectedWeekStart ? 1 : 0.35} />)}
                    </Bar>
                    <Line type="monotone" dataKey="average" name="Média de 3 semanas" stroke="hsl(var(--accent))" strokeWidth={2.5} dot={false} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div>
              <h5 className="mb-3 font-medium text-verde-profundo">Constância por prática</h5>
              <div className="grid gap-x-5 gap-y-3 sm:grid-cols-2">
                {data.current.practices.map((practice) => (
                  <div key={practice.key} className="min-w-0">
                    <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                      <span className="min-w-0 leading-relaxed text-foreground">{practice.label}</span>
                      <span className="shrink-0 text-muted-foreground">{practice.done}/{data.current.elapsedDays} · {practice.rate}%</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-bege">
                      <div className="h-full rounded-full bg-verde-medio transition-all" style={{ width: `${practice.rate}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <section className="border-t border-border pt-5" aria-live="polite">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-dourado" />
                  <h5 className="font-display text-lg text-verde-profundo">Resumo inteligente</h5>
                </div>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => void generate()}
                  disabled={generating || loading || data.current.totalDone === 0}
                  className="min-h-11 w-full sm:w-auto"
                >
                  {generating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
                  {generating ? "Analisando..." : summary ? "Atualizar análise" : "Gerar análise com IA"}
                </Button>
              </div>

              {error && <p className="mt-4 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-verde-profundo">{error}</p>}
              {data.current.totalDone === 0 ? (
                <p className="mt-4 text-sm text-muted-foreground">Registre uma prática nesta semana para liberar a análise inteligente.</p>
              ) : summary ? (
                <div className="mt-5 space-y-5">
                  <div>
                    <h6 className="font-display text-xl text-verde-profundo">{summary.title}</h6>
                    <p className="mt-2 text-sm leading-relaxed text-verde-profundo/85">{summary.overview}</p>
                  </div>
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="min-w-0">
                      <p className="mb-2 flex items-center gap-2 text-sm font-medium text-verde-profundo"><CheckCircle2 className="h-4 w-4" /> Pontos fortes</p>
                      <ul className="space-y-2 text-sm leading-relaxed text-muted-foreground">
                        {summary.strengths.map((item) => <li key={item} className="flex gap-2"><span className="text-verde-medio">•</span><span>{item}</span></li>)}
                      </ul>
                    </div>
                    <div className="min-w-0">
                      <p className="mb-2 flex items-center gap-2 text-sm font-medium text-verde-profundo"><Target className="h-4 w-4" /> Merece atenção</p>
                      <ul className="space-y-2 text-sm leading-relaxed text-muted-foreground">
                        {summary.attention.map((item) => <li key={item} className="flex gap-2"><span className="text-dourado">•</span><span>{item}</span></li>)}
                      </ul>
                    </div>
                  </div>
                  <div className="flex gap-3 rounded-xl border border-verde-medio/30 bg-verde-medio/5 p-4">
                    <Lightbulb className="mt-0.5 h-5 w-5 shrink-0 text-verde-medio" />
                    <div>
                      <p className="text-sm font-medium text-verde-profundo">Próximo passo</p>
                      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{summary.nextStep}</p>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">Gerado em {new Date(summary.generatedAt).toLocaleString("pt-BR")} com dados numéricos, sem enviar suas anotações pessoais.</p>
                </div>
              ) : (
                <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
                  A IA vai interpretar seus números, apontar avanços e sugerir um foco para os próximos dias. Seus diários e gratidões não são enviados.
                </p>
              )}
            </section>
          </>
        ) : null}
      </div>
    </section>
  );
}
