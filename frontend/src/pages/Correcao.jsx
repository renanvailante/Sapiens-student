import React, { useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { fetchProvasIndex, subscribeProvaItems, createResponseEvent } from "@/lib/firestore";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { CORRECAO } from "@/constants/testIds";
import { toast } from "sonner";
import { Upload, ScanLine, CheckCircle2, XCircle, Image as ImageIcon } from "lucide-react";

function uuid() {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

const LETTERS = ["A", "B", "C", "D", "E"];

/**
 * Correção de gabarito.
 * - Aluno escolhe a prova (grupo Firestore)
 * - Envia foto do gabarito OU marca manualmente
 * - Sistema compara com o gabarito armazenado em items (sem exibir perguntas)
 * - Cada resposta gera 1 response_event (append-only) em students/{student_id}/response_events
 *
 * A "análise automática" da foto aqui é feita client-side de forma simulada
 * (grid clicável sobre a imagem). Em produção, App 2 forneceria o serviço de OCR/visão;
 * App 1 apenas consome o resultado para gerar events. O contrato de events não muda.
 */
export default function Correcao() {
  const { user } = useAuth();
  const [provas, setProvas] = useState([]);
  const [provaId, setProvaId] = useState("");
  const [items, setItems] = useState([]);
  const [manual, setManual] = useState(true);
  const [photoUrl, setPhotoUrl] = useState(null);
  const [marks, setMarks] = useState({}); // numero -> letter
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const sessionIdRef = useRef(uuid());

  useEffect(() => {
    fetchProvasIndex(500).then(setProvas);
  }, []);

  useEffect(() => {
    if (!provaId) { setItems([]); return; }
    const unsub = subscribeProvaItems(provaId, setItems);
    return () => unsub && unsub();
  }, [provaId]);

  const numeros = useMemo(() => items.map((i) => i?.fonte?.numero).filter(Boolean).sort((a, b) => a - b), [items]);

  const onPhoto = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPhotoUrl(url);
    setManual(false);
    toast.info("Foto carregada. Marque cada resposta na grade abaixo — sem exibir a pergunta.");
  };

  const toggleMark = (n, L) => {
    setMarks((m) => ({ ...m, [n]: m[n] === L ? undefined : L }));
  };

  const submit = async () => {
    if (!user || !provaId || items.length === 0) return;
    setBusy(true);
    let ok = 0, total = 0, failed = 0;
    const perItem = [];
    try {
      for (const it of items) {
        const n = it?.fonte?.numero;
        const chosen = marks[n];
        if (!chosen) continue;
        const acertou = chosen === it.gabarito;
        total += 1;
        if (acertou) ok += 1;
        try {
          await createResponseEvent(user.student_id, {
            event_id: uuid(),
            session_id: sessionIdRef.current,
            attempt_id: uuid(),
            item_id: it.item_id,
            item_schema_version: it.item_schema_version || "1.2",
            item_hash: it.item_hash || null,
            timestamp: new Date().toISOString(),
            contexto: { tipo: "correcao_gabarito", prova_id: provaId, origem: photoUrl ? "foto" : "manual" },
            resposta: { alternativa_escolhida: chosen, acertou },
            desempenho: {},
            status: "respondida",
          });
        } catch (err) {
          failed += 1;
          console.error("event failed", it.item_id, err);
        }
        perItem.push({ numero: n, chosen, gabarito: it.gabarito, acertou });
      }
      setResult({ ok, total, failed, perItem });
      if (total === 0) toast.error("Marque ao menos uma resposta.");
      else if (failed) toast.warning(`${failed} evento(s) não puderam ser gravados.`);
      else toast.success(`${ok}/${total} corretas · registrado no Firestore`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-6 py-10" data-testid={CORRECAO.root}>
      <div className="mb-8">
        <div className="mono text-[10px] uppercase tracking-widest text-muted-foreground">correção de gabarito</div>
        <h1 className="serif text-5xl mt-2">Envie sua folha. <em className="not-italic text-primary">Só o gabarito.</em></h1>
        <p className="text-sm text-muted-foreground mt-2 max-w-xl">
          Nunca exibimos as perguntas do ENEM. Comparamos suas marcações com o gabarito armazenado
          no banco e registramos cada resposta como um evento no seu histórico.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="paper p-6 lg:col-span-1 space-y-5">
          <div className="space-y-2">
            <Label>1. Escolha a prova</Label>
            <Select value={provaId} onValueChange={setProvaId}>
              <SelectTrigger data-testid={CORRECAO.provaSelect}>
                <SelectValue placeholder="Selecione uma prova sincronizada" />
              </SelectTrigger>
              <SelectContent>
                {provas.length === 0 && <div className="px-3 py-2 text-xs text-muted-foreground">Sem provas no Firestore</div>}
                {provas.map((g) => (
                  <SelectItem key={g.prova_id} value={g.prova_id}>{g.prova_id} · {g.count}q</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>2. Foto do gabarito (opcional)</Label>
            <label htmlFor="photo" className="flex items-center gap-2 border border-dashed border-border rounded-sm px-3 py-4 cursor-pointer hover:bg-secondary">
              <Upload className="w-4 h-4 text-muted-foreground" />
              <span className="text-xs">Selecionar imagem</span>
              <input id="photo" type="file" accept="image/*" onChange={onPhoto}
                className="hidden" data-testid={CORRECAO.photoInput} />
            </label>
            {photoUrl && (
              <div data-testid={CORRECAO.photoPreview} className="relative">
                <img src={photoUrl} alt="gabarito" className="rounded-sm border border-border w-full" />
                <div className="absolute top-2 right-2 mono text-[10px] uppercase tracking-widest bg-background/80 px-2 py-1 rounded">
                  somente visual · não lemos o enunciado
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between">
            <Label htmlFor="manual-toggle" className="text-xs">Marcação manual</Label>
            <Switch id="manual-toggle" checked={manual} onCheckedChange={setManual}
              data-testid={CORRECAO.manualToggle} />
          </div>

          <Button onClick={submit} disabled={!provaId || busy || items.length === 0}
            className="w-full" data-testid={CORRECAO.submitButton}>
            <ScanLine className="w-4 h-4 mr-2" />
            {busy ? "Registrando…" : "Corrigir e registrar"}
          </Button>
        </Card>

        <Card className="paper p-6 lg:col-span-2">
          <div className="flex items-baseline justify-between mb-4">
            <h2 className="serif text-2xl">Grade de respostas</h2>
            <span className="mono text-[10px] uppercase tracking-widest text-muted-foreground">
              {numeros.length} questões
            </span>
          </div>

          {numeros.length === 0 ? (
            <div className="text-center py-10 text-sm text-muted-foreground flex flex-col items-center gap-3">
              <ImageIcon className="w-6 h-6" />
              Selecione uma prova para exibir a grade.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-1.5">
              {numeros.map((n) => {
                const item = items.find((it) => it?.fonte?.numero === n);
                const gab = item?.gabarito;
                const res = result?.perItem?.find((p) => p.numero === n);
                return (
                  <div key={n} className="flex items-center gap-2">
                    <span className="mono text-xs w-8 text-muted-foreground">{String(n).padStart(3, "0")}</span>
                    {LETTERS.map((L) => {
                      const on = marks[n] === L;
                      const wasRight = res && L === gab;
                      const wasWrong = res && res.chosen === L && !res.acertou;
                      return (
                        <button
                          key={L}
                          type="button"
                          onClick={() => toggleMark(n, L)}
                          data-testid={CORRECAO.alternativeCell(n, L)}
                          className={`w-8 h-8 rounded-sm border text-xs mono transition-colors
                            ${on ? "border-primary bg-primary text-primary-foreground" : "border-border hover:bg-secondary"}
                            ${wasRight ? "!border-accent !bg-accent !text-accent-foreground" : ""}
                            ${wasWrong ? "!border-destructive !bg-destructive !text-destructive-foreground" : ""}`}
                        >
                          {L}
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          )}

          {result && (
            <div className="mt-6 pt-6 border-t border-border" data-testid={CORRECAO.resultSummary}>
              <div className="flex items-center gap-3">
                <Badge className="mono" data-testid={CORRECAO.scoreBadge}>
                  {result.ok}/{result.total}
                </Badge>
                <span className="text-sm">
                  {result.total ? `${Math.round((result.ok / result.total) * 100)}% de acerto` : "sem marcações"}
                </span>
                {result.failed > 0 && <span className="text-xs text-destructive">· {result.failed} falharam</span>}
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {result.perItem.map((p) => (
                  <span key={p.numero} className="mono text-[10px] px-1.5 py-0.5 rounded-sm border border-border">
                    {p.numero}
                    {p.acertou ? <CheckCircle2 className="inline w-3 h-3 ml-1 text-accent" />
                               : <XCircle className="inline w-3 h-3 ml-1 text-destructive" />}
                  </span>
                ))}
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
