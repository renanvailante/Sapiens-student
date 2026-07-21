import React, { useEffect, useState } from "react";
import { fetchProvasIndex } from "@/lib/firestore";
import { useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PROVAS } from "@/constants/testIds";
import { BookOpen, ArrowRight, RefreshCw } from "lucide-react";

export default function Provas() {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const nav = useNavigate();

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const g = await fetchProvasIndex(500);
      setGroups(g);
    } catch (e) {
      setError(e?.code === "permission-denied"
        ? "Regras do Firestore não permitem leitura de `items` a partir do client. Aplique o firestore.rules gerado (ou libere leitura para `items`) e recarregue."
        : (e?.message || "Falha ao ler Firestore"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  return (
    <div className="max-w-6xl mx-auto px-6 py-10" data-testid={PROVAS.root}>
      <div className="flex items-end justify-between mb-8">
        <div>
          <div className="mono text-[10px] uppercase tracking-widest text-muted-foreground">provas anteriores</div>
          <h1 className="serif text-5xl mt-2">O que já caiu.</h1>
          <p className="text-sm text-muted-foreground mt-2 max-w-lg">
            Questões agrupadas automaticamente por banca, ano, caderno e disciplina.
            Novos itens sincronizados do banco aparecem sozinhos.
          </p>
        </div>
        <Button variant="ghost" size="sm" onClick={load}>
          <RefreshCw className="w-3.5 h-3.5 mr-1" /> atualizar
        </Button>
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">Carregando índice do Firestore…</p>
      ) : error ? (
        <Card className="paper p-8 border-destructive/40" data-testid="provas-error-state">
          <div className="mono text-[10px] uppercase tracking-widest text-destructive mb-2">firestore</div>
          <h3 className="serif text-2xl mb-2">Acesso negado às questões</h3>
          <p className="text-sm text-muted-foreground max-w-xl">{error}</p>
        </Card>
      ) : groups.length === 0 ? (
        <Card className="paper p-10 text-center" data-testid={PROVAS.emptyState}>
          <BookOpen className="w-8 h-8 mx-auto text-muted-foreground mb-4" />
          <h3 className="serif text-2xl mb-2">Nenhuma prova sincronizada ainda.</h3>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            A coleção <code className="mono text-xs">items</code> no Firestore ainda está vazia.
            Assim que o App 2 publicar questões, elas aparecerão aqui automaticamente — sem cache manual.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
          data-testid={PROVAS.groupList}>
          {groups.map((g) => (
            <Card key={g.prova_id} className="paper p-5 flex flex-col justify-between hover:shadow-lg transition-shadow"
              data-testid={PROVAS.groupCard}>
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Badge variant="outline" className="mono text-[10px]">{g.banca || "?"}</Badge>
                  <Badge variant="outline" className="mono text-[10px]">{g.ano || "?"}</Badge>
                  <Badge variant="secondary" className="mono text-[10px]">{g.caderno || "?"}</Badge>
                </div>
                <h3 className="serif text-2xl leading-tight capitalize">{g.disciplina}</h3>
                <p className="mono text-[10px] text-muted-foreground mt-2">{g.prova_id}</p>
              </div>
              <div className="mt-6 flex items-center justify-between">
                <span className="text-xs text-muted-foreground">{g.count} questões</span>
                <Button size="sm" variant="ghost" onClick={() => nav(`/provas/${encodeURIComponent(g.prova_id)}`)}
                  data-testid={PROVAS.openProvaButton}>
                  abrir <ArrowRight className="w-3.5 h-3.5 ml-1" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
