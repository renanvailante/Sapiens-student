import React, { useCallback, useEffect, useRef, useState } from "react";
import { fetchItemsPage } from "@/lib/firestore";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FEED } from "@/constants/testIds";
import { Sparkles } from "lucide-react";

export default function Feed() {
  const [items, setItems] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const seenRef = useRef(new Set());
  const sentinelRef = useRef(null);

  const loadMore = useCallback(async () => {
    if (loading || !hasMore) return;
    setLoading(true);
    try {
      const { items: page, cursor: next, hasMore: more } = await fetchItemsPage(cursor, 12);
      const fresh = page.filter((it) => {
        const id = it.item_id || it._docId;
        if (seenRef.current.has(id)) return false;
        seenRef.current.add(id);
        return true;
      });
      setItems((prev) => [...prev, ...fresh]);
      setCursor(next);
      setHasMore(more);
    } catch (e) {
      setHasMore(false);
      setError(e?.code === "permission-denied"
        ? "Regras do Firestore bloqueiam a leitura de `items`. Aplique o firestore.rules gerado."
        : (e?.message || "Erro ao carregar"));
    } finally {
      setLoading(false);
    }
  }, [cursor, hasMore, loading]);

  useEffect(() => { loadMore(); /* eslint-disable-next-line */ }, []);

  // IntersectionObserver-based infinite scroll
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const io = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) loadMore();
    }, { rootMargin: "600px" });
    io.observe(el);
    return () => io.disconnect();
  }, [loadMore]);

  return (
    <div className="max-w-3xl mx-auto px-6 py-10" data-testid={FEED.root}>
      <div className="mb-8">
        <div className="mono text-[10px] uppercase tracking-widest text-muted-foreground">feed infinito</div>
        <h1 className="serif text-5xl mt-2">Pratique sem parar.</h1>
        <p className="text-sm text-muted-foreground mt-2 max-w-lg">
          Questões carregadas em lotes do Firestore. Sem listener global — só paginação com cache local.
        </p>
      </div>

      {error && (
        <Card className="paper p-6 border-destructive/40 mb-4" data-testid="feed-error-state">
          <div className="mono text-[10px] uppercase tracking-widest text-destructive mb-1">firestore</div>
          <p className="text-sm text-muted-foreground">{error}</p>
        </Card>
      )}

      {items.length === 0 && !loading && !error && (
        <Card className="paper p-10 text-center" data-testid={FEED.emptyState}>
          <Sparkles className="w-8 h-8 mx-auto text-muted-foreground mb-4" />
          <h3 className="serif text-2xl mb-2">Aguardando questões.</h3>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            Assim que a coleção <code className="mono text-xs">items</code> receber novos documentos, eles chegarão aqui.
          </p>
        </Card>
      )}

      <div className="space-y-4">
        {items.map((it) => (
          <Card key={it.item_id || it._docId} className="paper p-6" data-testid={FEED.itemCard}>
            <div className="flex items-baseline justify-between mb-2">
              <div className="flex items-center gap-2 flex-wrap">
                {it.fonte?.banca && <Badge variant="outline" className="mono text-[10px]">{it.fonte.banca}</Badge>}
                {it.fonte?.ano && <Badge variant="outline" className="mono text-[10px]">{it.fonte.ano}</Badge>}
                {it.fonte?.caderno && <Badge variant="secondary" className="mono text-[10px]">{it.fonte.caderno}</Badge>}
                {it.disciplina && <Badge variant="secondary" className="mono text-[10px] capitalize">{it.disciplina}</Badge>}
              </div>
              <span className="mono text-[10px] text-muted-foreground">#{it.fonte?.numero ?? "?"}</span>
            </div>
            {it.enunciado && (
              <p className="text-[15px] leading-relaxed line-clamp-6 whitespace-pre-wrap">{it.enunciado}</p>
            )}
            {it.tema_objetivo && (
              <div className="mt-3 mono text-[10px] uppercase tracking-widest text-muted-foreground">
                tema: {it.tema_objetivo}
              </div>
            )}
          </Card>
        ))}
      </div>

      <div ref={sentinelRef} data-testid={FEED.loadingSentinel} className="py-10 text-center">
        {loading ? (
          <span className="mono text-xs text-muted-foreground">carregando mais…</span>
        ) : hasMore ? (
          <span className="mono text-xs text-muted-foreground">role para carregar</span>
        ) : items.length > 0 ? (
          <span className="mono text-xs text-muted-foreground">— fim —</span>
        ) : null}
      </div>
    </div>
  );
}
