import { describe, expect, it } from "vitest";
import { buildWeeklyTrends, mondayOfWeek } from "./weeklyTrends";

const done = (log_date: string, practice_key: string) => ({ log_date, practice_key, completed: true });

describe("resumo semanal de práticas", () => {
  it("considera segunda-feira como início da semana", () => {
    expect(mondayOfWeek("2026-12-04")).toBe("2026-11-30");
    expect(mondayOfWeek("2026-11-30")).toBe("2026-11-30");
    expect(mondayOfWeek("2026-12-06")).toBe("2026-11-30");
  });

  it("divide a semana atual pelos dias decorridos, sem contar dias futuros", () => {
    const result = buildWeeklyTrends([
      done("2026-11-30", "oracao"),
      done("2026-12-01", "oracao"),
    ], "2026-12-02", "2026-11-30");

    expect(result.current.elapsedDays).toBe(3);
    expect(result.current.target).toBe(42);
    expect(result.current.totalDone).toBe(2);
    expect(result.current.adherence).toBe(5);
    expect(result.current.practices.find((practice) => practice.key === "oracao")?.rate).toBe(67);
  });

  it("separa manhã e noite e converte o identificador antigo da meditação", () => {
    const result = buildWeeklyTrends([
      done("2026-12-04", "oracao"),
      done("2026-12-04", "telas"),
      done("2026-12-04", "respiracao_sono"),
    ], "2026-12-04", "2026-11-30");

    expect(result.current.elapsedDays).toBe(5);
    expect(result.current.morningRate).toBe(3);
    expect(result.current.nightRate).toBe(5);
    expect(result.current.totalDone).toBe(3);
    expect(result.current.practices.find((practice) => practice.key === "meditacao_sono")?.done).toBe(1);
  });

  it("compara a semana selecionada com os sete dias anteriores", () => {
    const result = buildWeeklyTrends([
      ...Array.from({ length: 14 }, (_, index) => done("2026-11-30", [
        "oracao", "afirmacao", "gratidao", "meditacao", "visualizacao", "atividade",
        "cafeina", "telas", "relaxamento", "diario", "gratidao_noite", "leitura", "meditacao_sono", "ambiente_sono",
      ][index])),
      done("2026-11-23", "oracao"),
    ], "2026-12-04", "2026-11-30");

    expect(result.current.adherence).toBe(20);
    expect(result.previous?.adherence).toBe(1);
    expect(result.current.adherence - (result.previous?.adherence ?? 0)).toBe(19);
    expect(result.current.fullDays).toBe(1);
  });
});
