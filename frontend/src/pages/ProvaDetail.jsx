import React, { useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { subscribeProvaItems, createResponseEvent } from "@/lib/firestore";
import { useAuth } from "@/context/AuthContext";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PROVAS } from "@/constants/testIds";
import { toast } from "sonner";
import { CheckCircle2, XCircle, Radio, ArrowLeft } from "lucide-react";

// v4 uuid without extra dep
function uuid() {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

const LETTERS = ["A", "B", "C", "D", "E"];

export default function ProvaDetail() {
  const { provaId } = useParams();
  const { user } = useAuth();
  const nav = useNavigate();

  const [items, setItems] = useState([]);
  const [live, setLive] = useState(false);
  const [answers, setAnswers] = useState({});   // itemId -> letter
  const [results, setResults] = useState({});   // itemId -> { acertou, tempo }
  const [submitting, setSubmitting] = useState(false);
  const startedAtRef = useRef({});              // itemId -> ts
  const sessionIdRef = useRef(uuid());

  useEffect(() => {
    // Scoped onSnapshot: only this prova (max ~90 items). Never global.
    const unsub = subscribeProvaItems(provaId, (its) => {
      setItems(its);
      setLive(true);
    });
    return () => unsub && unsub();
  }, [provaId]);

  const chooseAnswer = (itemId, letter) => {
    if (!startedAtRef.current[itemId]) startedAtRef.current[itemId] = Date.now();
    setAnswers((a) => ({ ...a, [itemId]: letter }));
  };

  const submitAll = async () => {
    if (!user) return;
    setSubmitting(true);
    const newResults = {};
    try {
      for (const it of items) {
        const chosen = answers[it.item_id];
        if (!chosen) continue;
        if (results[it.item_id]) continue; // already submitted
        const startedAt = startedAtRef.current[it.item_id] || Date.now();
        const seconds = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
        const acertou = chosen === it.gabarito;
        const evt = {
          event_id: uuid(),
          session_id: sessionIdRef.current,
          attempt_id: uuid(),
          item_id: it.item_id,
          item_schema_version: it.item_schema_version || "1.2",
          item_hash: it.item_hash || null,
          timestamp: new Date().toISOString(),
          contexto: { tipo: "prova", prova_id: provaId, origem: "simulado" },
          resposta: { alternativa_escolhida: chosen, acertou },
          desempenho: { tempo_resposta_segundos: seconds },
          status: "respondida",
        };
        await createResponseEvent(user.student_id, evt);
        newResults[it.item_id] = { acertou, tempo: seconds, chosen };
      }
      setResults((r) => ({ ...r, ...newResults }));
      const n = Object.keys(newResults).length;
      toast.success(`${n} resposta(s) registradas no Firestore.`);
    } catch (e) {
      console.error(e);
      toast.error(e?.message || "Falha ao registrar eventos");
    } finally {
      setSubmitting(false);
    }
  };

  const pending = items.filter((it) => answers[it.item_id] && !results[it.item_id]).length;

  return (
    <div className="max-w-4xl mx-auto px-6 py-10" data-testid={PROVAS.detailRoot}>
      <div className="flex items-center justify-between mb-6">
        <Button variant="ghost" size="sm" onClick={() => nav("/provas")}>
          <ArrowLeft className="w-3.5 h-3.5 mr-1" /> voltar
        </Button>
        <div className="flex items-center gap-2" data-testid={PROVAS.syncBadge}>
          <Radio className={`w-3 h-3 ${live ? "text-accent animate-pulse" : "text-muted-foreground"}`} />
          <span className="mono text-[10px] uppercase tracking-widest text-muted-foreground">
            {live ? "sync ao vivo" : "conectando…"}
          </span>
        </div>
      </div>

      <div className="mb-8">
        <div className="mono text-[10px] uppercase tracking-widest text-muted-foreground">prova</div>
        <h1 className="serif text-4xl mt-1 mono">{provaId}</h1>
        <p className="text-xs text-muted-foreground mt-1">{items.length} questões · ordenadas por número</p>
      </div>

      {items.length === 0 ? (
        <Card className="paper p-8 text-center">
          <p className="text-sm text-muted-foreground">Nenhuma questão para esta prova ainda.</p>
        </Card>
      ) : (
        <div className="space-y-5">
          {items.map((it) => {
            const chosen = answers[it.item_id];
            const res = results[it.item_id];
            return (
              <Card key={it.item_id} className="paper p-6" data-testid={PROVAS.itemCard}>
                <div className="flex items-baseline justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="mono text-[10px] uppercase tracking-widest text-muted-foreground">questão</span>
                    <span className="serif text-3xl leading-none">{it?.fonte?.numero ?? "?"}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {it.disciplina && <Badge variant="outline" className="mono text-[10px] capitalize">{it.disciplina}</Badge>}
                    {typeof it.dificuldade_global === "number" && (
                      <Badge variant="secondary" className="mono text-[10px]">
                        dif. {it.dificuldade_global.toFixed(2)}
                      </Badge>
                    )}
                  </div>
                </div>

                {it.enunciado && (
                  <p className="text-[15px] leading-relaxed whitespace-pre-wrap mb-4">{it.enunciado}</p>
                )}

                {Array.isArray(it.recursos_visuais) && it.recursos_visuais.length > 0 && (
                  <div className="mb-4 grid grid-cols-2 gap-2">
                    {it.recursos_visuais.map((url, i) => (
                      <img key={i} src={url} alt="" className="rounded border border-border" />
                    ))}
                  </div>
                )}

                <div className="grid gap-2">
                  {LETTERS.map((L) => {
                    const alt = it?.alternativas?.[L];
                    if (!alt) return null;
                    const selected = chosen === L;
                    const isRight = res && L === it.gabarito;
                    const isWrongChoice = res && res.chosen === L && !res.acertou;
                    return (
                      <button
                        key={L}
                        type="button"
                        onClick={() => !res && chooseAnswer(it.item_id, L)}
                        disabled={!!res}
                        data-testid={`prova-answer-${it?.fonte?.numero}-${L}`}
                        className={`text-left px-4 py-3 border rounded-sm transition-colors flex gap-3
                          ${selected && !res ? "border-primary bg-primary/5" : "border-border"}
                          ${isRight ? "border-accent bg-accent/10" : ""}
                          ${isWrongChoice ? "border-destructive bg-destructive/10" : ""}
                          ${!res ? "hover:bg-secondary" : "cursor-default"}`}
                      >
                        <span className={`mono text-xs w-5 shrink-0 ${selected ? "text-primary" : "text-muted-foreground"}`}>{L}</span>
                        <span className="text-sm">{alt}</span>
                      </button>
                    );
                  })}
                </div>

                {res && (
                  <div className="mt-3 flex items-center gap-2 text-xs">
                    {res.acertou ? (
                      <><CheckCircle2 className="w-3.5 h-3.5 text-accent" /><span className="text-accent">Acerto</span></>
                    ) : (
                      <><XCircle className="w-3.5 h-3.5 text-destructive" /><span className="text-destructive">Erro · gabarito: {it.gabarito}</span></>
                    )}
                    <span className="mono text-[10px] text-muted-foreground ml-auto">{res.tempo}s</span>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {items.length > 0 && (
        <div className="sticky bottom-4 mt-8 flex justify-end">
          <Button onClick={submitAll} disabled={submitting || pending === 0}
            data-testid={PROVAS.submitAnswer} className="shadow-lg">
            {submitting ? "Registrando…" : `Registrar ${pending} resposta(s)`}
          </Button>
        </div>
      )}
    </div>
  );
}
