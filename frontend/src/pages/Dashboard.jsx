import React, { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { fetchMyEvents } from "@/lib/firestore";
import { DASHBOARD } from "@/constants/testIds";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, XCircle, Target, Timer, Flame, Sigma } from "lucide-react";

function Stat({ label, value, sub, icon: Icon, testid }) {
  return (
    <Card className="paper p-5 relative">
      <div className="flex items-start justify-between">
        <div>
          <div className="mono text-[10px] uppercase tracking-widest text-muted-foreground">{label}</div>
          <div className="serif text-4xl mt-2" data-testid={testid}>{value}</div>
          {sub && <div className="text-xs text-muted-foreground mt-1">{sub}</div>}
        </div>
        <Icon className="w-4 h-4 text-muted-foreground" />
      </div>
    </Card>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        const { events } = await fetchMyEvents(user.student_id, null, 200);
        setEvents(events);
      } finally {
        setLoading(false);
      }
    })();
  }, [user]);

  const stats = useMemo(() => {
    const total = events.length;
    const acertos = events.filter((e) => e?.resposta?.acertou === true).length;
    const acc = total ? Math.round((acertos / total) * 100) : 0;
    const tempo = events
      .map((e) => e?.desempenho?.tempo_resposta_segundos)
      .filter((x) => typeof x === "number");
    const avg = tempo.length ? Math.round(tempo.reduce((a, b) => a + b, 0) / tempo.length) : 0;

    // streak: consecutive answered days
    const days = new Set(events.map((e) => (e.timestamp || "").slice(0, 10)).filter(Boolean));
    let streak = 0;
    const today = new Date();
    for (let i = 0; i < 60; i++) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      if (days.has(iso)) streak++;
      else if (i > 0) break;
    }

    // discipline breakdown (from context.prova_id if available)
    const disc = new Map();
    events.forEach((e) => {
      const key = e?.contexto?.prova_id || "geral";
      const cur = disc.get(key) || { total: 0, ok: 0 };
      cur.total += 1;
      if (e?.resposta?.acertou) cur.ok += 1;
      disc.set(key, cur);
    });
    return { total, acertos, acc, avg, streak, disc: Array.from(disc.entries()) };
  }, [events]);

  return (
    <div className="max-w-6xl mx-auto px-6 py-10" data-testid={DASHBOARD.root}>
      <div className="mb-8">
        <div className="mono text-[10px] uppercase tracking-widest text-muted-foreground">painel do participante</div>
        <h1 className="serif text-5xl mt-2">
          Olá, <em className="not-italic">{user?.name?.split(" ")[0] || "aluno"}</em>.
        </h1>
        <div className="rule mt-4 max-w-md" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-10">
        <Stat label="questões respondidas" value={stats.total} icon={Sigma}
          testid={DASHBOARD.statTotalAnswered} />
        <Stat label="taxa de acerto" value={`${stats.acc}%`} sub={`${stats.acertos} corretas`}
          icon={Target} testid={DASHBOARD.statAccuracy} />
        <Stat label="ofensiva" value={`${stats.streak}d`} sub="dias consecutivos"
          icon={Flame} testid={DASHBOARD.statStreak} />
        <Stat label="tempo médio" value={`${stats.avg}s`} sub="por questão"
          icon={Timer} testid={DASHBOARD.statAvgTime} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="paper p-6 lg:col-span-2" data-testid={DASHBOARD.recentEventsList}>
          <div className="flex items-baseline justify-between mb-4">
            <h2 className="serif text-2xl">Atividade recente</h2>
            <span className="mono text-[10px] uppercase tracking-widest text-muted-foreground">últimos eventos</span>
          </div>
          {loading ? (
            <p className="text-sm text-muted-foreground">Carregando…</p>
          ) : events.length === 0 ? (
            <div className="text-sm text-muted-foreground py-8 text-center">
              Nada por aqui ainda. Responda uma prova para ver sua trilha.
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {events.slice(0, 12).map((e) => (
                <li key={e._docId} className="py-2.5 flex items-center gap-3">
                  {e.resposta?.acertou ? (
                    <CheckCircle2 className="w-4 h-4 text-accent" />
                  ) : (
                    <XCircle className="w-4 h-4 text-destructive" />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="text-sm truncate">{e.item_id}</div>
                    <div className="mono text-[10px] text-muted-foreground">
                      {(e.timestamp || "").replace("T", " ").slice(0, 16)} · {e.contexto?.prova_id || "avulsa"}
                    </div>
                  </div>
                  <Badge variant="outline" className="mono text-[10px]">
                    {e.resposta?.alternativa_escolhida || "—"}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="paper p-6" data-testid={DASHBOARD.disciplineBreakdown}>
          <div className="flex items-baseline justify-between mb-4">
            <h2 className="serif text-2xl">Por prova</h2>
            <span className="mono text-[10px] uppercase tracking-widest text-muted-foreground">acerto</span>
          </div>
          {stats.disc.length === 0 ? (
            <p className="text-sm text-muted-foreground">Sem dados ainda.</p>
          ) : (
            <ul className="space-y-3">
              {stats.disc.slice(0, 8).map(([id, s]) => {
                const pct = Math.round((s.ok / s.total) * 100);
                return (
                  <li key={id}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="mono truncate max-w-[180px]">{id}</span>
                      <span className="mono">{pct}%</span>
                    </div>
                    <div className="h-1.5 bg-muted rounded-sm overflow-hidden">
                      <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
