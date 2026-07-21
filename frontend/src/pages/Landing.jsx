import React from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { LANDING } from "@/constants/testIds";
import { BookOpen, ScanLine, LineChart, Infinity as InfinityIcon } from "lucide-react";

export default function Landing() {
  return (
    <div className="min-h-screen relative overflow-hidden">
      <div className="max-w-6xl mx-auto px-6 py-6 flex items-center justify-between">
        <div className="flex items-baseline gap-2">
          <span className="serif text-2xl">Sapiens</span>
          <span className="mono text-[10px] uppercase tracking-[0.3em] text-muted-foreground">app 1</span>
        </div>
        <div className="flex gap-2">
          <Link to="/login"><Button variant="ghost" size="sm">Entrar</Button></Link>
          <Link to="/register"><Button size="sm">Criar conta</Button></Link>
        </div>
      </div>

      <section className="max-w-6xl mx-auto px-6 pt-16 pb-24" data-testid={LANDING.hero}>
        <div className="mono text-[10px] uppercase tracking-[0.3em] text-muted-foreground mb-6">
          preparação para o enem · fonte única de questões
        </div>
        <h1 className="serif text-6xl md:text-7xl lg:text-8xl leading-[0.92] max-w-5xl">
          O banco de questões que <em className="not-italic text-primary">nunca</em> repete
          <br /> o que você já sabe.
        </h1>
        <p className="mt-8 text-lg max-w-xl text-muted-foreground">
          Provas anteriores agrupadas automaticamente, correção de gabarito por foto,
          e um feed infinito de prática — tudo alimentado por uma única coleção viva no Firestore.
        </p>
        <div className="mt-10 flex gap-3">
          <Link to="/register"><Button size="lg" data-testid={LANDING.getStartedButton}>Começar agora</Button></Link>
          <Link to="/login"><Button size="lg" variant="outline">Já tenho conta</Button></Link>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-6 pb-24 grid md:grid-cols-4 gap-4">
        {[
          { icon: BookOpen, title: "Provas anteriores", body: "Agrupadas por banca, ano, caderno e disciplina. Novos itens se encaixam sozinhos." },
          { icon: ScanLine, title: "Correção por foto", body: "Envie o gabarito, marque as respostas, receba o resultado — sem ver as perguntas." },
          { icon: LineChart, title: "Painel individual", body: "Acertos, tempo médio, ofensiva. Sua trilha aparece em tempo real." },
          { icon: InfinityIcon, title: "Feed infinito", body: "Prática paginada, com cache local. Nunca listener aberto sobre a coleção inteira." },
        ].map(({ icon: Icon, title, body }, i) => (
          <div key={i} className="paper p-5">
            <Icon className="w-4 h-4 text-primary mb-3" />
            <h3 className="serif text-2xl mb-1">{title}</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">{body}</p>
          </div>
        ))}
      </section>

      <div className="border-t border-border py-6 text-center">
        <div className="mono text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
          leituras: <span className="text-foreground">items</span> · escritas: <span className="text-foreground">students/&#123;id&#125;/response_events</span> · append-only
        </div>
      </div>
    </div>
  );
}
