import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { GatewayError, streamResponse } from "npm:@lovable.dev/ai-gateway";
import type {} from "../_shared/ai-gateway/models.d.ts";
import {
  addDays,
  buildWeeklyTrends,
  isDateKey,
  type PracticeLogRow,
  type StoredWeeklySummary,
  type WeeklySummary,
  type WeeklyTrendsResult,
} from "../_shared/weeklyTrends.ts";

const MODEL = "openai/gpt-6-astra";
const JSON_HEADERS = { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" };

function json(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), { status, headers: JSON_HEADERS });
}

async function sourceHash(value: unknown): Promise<string> {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function parseSummary(value: string): WeeklySummary {
  const parsed: unknown = JSON.parse(value);
  if (!parsed || typeof parsed !== "object") throw new Error("A IA retornou um formato inválido");
  const candidate = parsed as Record<string, unknown>;
  const strings = (items: unknown) => Array.isArray(items) && items.every((item) => typeof item === "string");
  if (
    typeof candidate.title !== "string" ||
    typeof candidate.overview !== "string" ||
    !strings(candidate.strengths) ||
    !strings(candidate.attention) ||
    typeof candidate.nextStep !== "string"
  ) throw new Error("A IA retornou um resumo incompleto");
  return {
    title: candidate.title,
    overview: candidate.overview,
    strengths: candidate.strengths as string[],
    attention: candidate.attention as string[],
    nextStep: candidate.nextStep,
  };
}

function localToday(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const get = (type: string) => parts.find((part) => part.type === type)?.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Método não permitido" }, 405);

  try {
    const authorization = req.headers.get("Authorization");
    if (!authorization?.startsWith("Bearer ")) return json({ error: "Entre novamente para ver suas tendências." }, 401);

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      { auth: { autoRefreshToken: false, persistSession: false } },
    );
    const { data: authData, error: authError } = await supabase.auth.getUser(authorization.slice(7));
    if (authError || !authData.user) return json({ error: "Sua sessão expirou. Entre novamente." }, 401);
    const userId = authData.user.id;

    const body = await req.json().catch(() => ({})) as { action?: string; today?: string; weekStart?: string };
    const action = body.action === "summarize" ? "summarize" : "trends";
    const today = body.today ?? localToday();
    if (!isDateKey(today)) return json({ error: "Data atual inválida." }, 400);
    if (body.weekStart !== undefined && !isDateKey(body.weekStart)) return json({ error: "Semana inválida." }, 400);

    let trends;
    try {
      trends = buildWeeklyTrends([], today, body.weekStart, 8);
    } catch (error) {
      return json({ error: error instanceof Error ? error.message : "Semana inválida." }, 400);
    }
    const firstDate = trends.weeks[0].weekStart;
    const lastDate = addDays(trends.selectedWeekStart, 6);
    const { data: logs, error: logsError } = await supabase
      .from("daily_practice_logs")
      .select("log_date,practice_key,completed")
      .eq("user_id", userId)
      .eq("completed", true)
      .gte("log_date", firstDate)
      .lte("log_date", lastDate);
    if (logsError) throw logsError;

    trends = buildWeeklyTrends((logs ?? []) as PracticeLogRow[], today, body.weekStart, 8);
    const hash = await sourceHash({ current: trends.current, previous: trends.previous });
    const { data: cached, error: cacheError } = await supabase
      .from("weekly_practice_summaries")
      .select("summary,source_hash,generated_at")
      .eq("user_id", userId)
      .eq("week_start", trends.selectedWeekStart)
      .maybeSingle();
    if (cacheError) throw cacheError;

    const cachedSummary: StoredWeeklySummary | null = cached && cached.source_hash === hash
      ? { ...(cached.summary as WeeklySummary), generatedAt: cached.generated_at as string }
      : null;
    const result: WeeklyTrendsResult = { ...trends, summary: cachedSummary, sourceHash: hash };
    if (action === "trends" || cachedSummary) return json(result);
    if (trends.current.totalDone === 0) {
      return json({ error: "Registre ao menos uma prática nesta semana antes de gerar a análise." }, 400);
    }

    const prompt = `Você é um coach de hábitos do portal Nova Essenvia. Escreva em português do Brasil, com tom acolhedor, objetivo e sem julgamentos.
Analise SOMENTE os números agregados abaixo. Não invente registros, não faça diagnósticos e não prometa resultados de saúde.
Compare a semana selecionada com a anterior, cite números reais quando úteis, reconheça que a semana atual pode estar incompleta usando elapsedDays e proponha um próximo passo pequeno e realista.
Responda no JSON estrito solicitado: title (até 70 caracteres), overview (até 500 caracteres), strengths (1 a 3 itens), attention (1 a 3 itens) e nextStep (até 300 caracteres).

SEMANA SELECIONADA:
${JSON.stringify(trends.current)}

SEMANA ANTERIOR:
${JSON.stringify(trends.previous)}

DATA DE REFERÊNCIA: ${today}`;

    const stream = await streamResponse({
      model: MODEL,
      input: prompt,
      reasoning: { effort: "low" },
      max_output_tokens: 1600,
      text: {
        format: {
          type: "json_schema",
          name: "weekly_practice_summary",
          strict: true,
          schema: {
            type: "object",
            additionalProperties: false,
            properties: {
              title: { type: "string" },
              overview: { type: "string" },
              strengths: { type: "array", items: { type: "string" }, minItems: 1, maxItems: 3 },
              attention: { type: "array", items: { type: "string" }, minItems: 1, maxItems: 3 },
              nextStep: { type: "string" },
            },
            required: ["title", "overview", "strengths", "attention", "nextStep"],
          },
        },
      },
    });

    let text = "";
    let refusal = "";
    for await (const event of stream) {
      if (event.type === "response.output_text.delta") text += event.delta;
      if (event.type === "response.refusal.delta") refusal += event.delta;
      if (event.type === "response.failed") throw new Error("A IA não conseguiu concluir o resumo.");
    }
    if (refusal) return json({ error: `A IA recusou esta análise: ${refusal}` }, 422);
    if (!text) return json({ error: "A IA não retornou conteúdo. Tente novamente mais tarde." }, 502);
    const summary = parseSummary(text);

    const { data: saved, error: saveError } = await supabase
      .from("weekly_practice_summaries")
      .upsert({
        user_id: userId,
        week_start: trends.current.weekStart,
        week_end: trends.current.weekEnd,
        summary,
        source_hash: hash,
        model: MODEL,
        generated_at: new Date().toISOString(),
      }, { onConflict: "user_id,week_start" })
      .select("generated_at")
      .single();
    if (saveError) throw saveError;

    return json({ ...result, summary: { ...summary, generatedAt: saved.generated_at } });
  } catch (error) {
    if (error instanceof GatewayError) {
      console.error("weekly-trends gateway", error.code, error.httpStatus, error.ids);
      const status = error.httpStatus === 402 || error.httpStatus === 403 || error.httpStatus === 429 ? error.httpStatus : 502;
      const message = error.httpStatus === 402
        ? "Os créditos de IA acabaram. Recarregue o workspace para gerar novos resumos."
        : error.httpStatus === 403
          ? "O acesso à IA está bloqueado neste workspace."
          : error.httpStatus === 429
            ? "Muitas análises foram solicitadas. Aguarde um pouco antes de tentar novamente."
            : "Não foi possível gerar o resumo agora. Seus registros continuam salvos.";
      return json({ error: message }, status);
    }
    console.error("weekly-trends error", error);
    return json({ error: "Não foi possível concluir a análise. Tente novamente." }, 500);
  }
});
