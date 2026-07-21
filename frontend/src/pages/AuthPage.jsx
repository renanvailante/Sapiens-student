import React, { useState } from "react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { LOGIN, REGISTER } from "@/constants/testIds";

export default function AuthPage({ mode = "login" }) {
  const isLogin = mode === "login";
  const { login, register } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (isLogin) {
        await login(form.email, form.password);
      } else {
        if (form.password !== form.confirm) {
          toast.error("Senhas não conferem");
          setBusy(false);
          return;
        }
        await register(form.name, form.email, form.password);
      }
      const to = loc.state?.from || "/dashboard";
      nav(to, { replace: true });
    } catch (err) {
      const detail = err?.response?.data?.detail || err.message;
      toast.error(typeof detail === "string" ? detail : "Falha na autenticação");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* Left editorial column */}
      <div className="hidden lg:flex flex-col justify-between p-12 bg-foreground text-background relative overflow-hidden">
        <div className="mono text-[10px] uppercase tracking-[0.3em] opacity-60">sapiens · aluno</div>
        <div>
          <h1 className="serif text-6xl leading-[0.95] mb-6">
            Estude o que <em className="not-italic text-primary">realmente</em>
            <br /> cai na sua prova.
          </h1>
          <p className="max-w-md text-background/70 leading-relaxed">
            Um banco vivo de questões do ENEM, sincronizado em tempo real. Provas anteriores,
            correção automática de gabarito e um feed infinito para praticar sem parar.
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs text-background/50">
          <span className="mono">firestore/items</span>
          <span>·</span>
          <span>read-only · schema 1.2</span>
        </div>
      </div>

      {/* Right form column */}
      <div className="flex items-center justify-center p-8">
        <form onSubmit={submit} className="w-full max-w-sm space-y-6">
          <div>
            <div className="mono text-[10px] uppercase tracking-widest text-muted-foreground mb-2">
              {isLogin ? "acesso" : "novo aluno"}
            </div>
            <h2 className="serif text-4xl">
              {isLogin ? "Entrar na sua trilha" : "Crie sua conta"}
            </h2>
          </div>

          {!isLogin && (
            <div className="space-y-1.5">
              <Label htmlFor="name">Nome</Label>
              <Input id="name" data-testid={REGISTER.nameInput} value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email"
              data-testid={isLogin ? LOGIN.emailInput : REGISTER.emailInput}
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="password">Senha</Label>
            <Input id="password" type="password"
              data-testid={isLogin ? LOGIN.passwordInput : REGISTER.passwordInput}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })} required />
          </div>

          {!isLogin && (
            <div className="space-y-1.5">
              <Label htmlFor="confirm">Confirmar senha</Label>
              <Input id="confirm" type="password" data-testid={REGISTER.passwordConfirmInput}
                value={form.confirm}
                onChange={(e) => setForm({ ...form, confirm: e.target.value })} required />
            </div>
          )}

          <Button type="submit" disabled={busy} className="w-full"
            data-testid={isLogin ? LOGIN.submitButton : REGISTER.submitButton}>
            {busy ? "Aguarde..." : isLogin ? "Entrar" : "Criar conta"}
          </Button>

          <p className="text-sm text-muted-foreground text-center">
            {isLogin ? (
              <>Ainda não tem conta?{" "}
                <Link to="/register" className="text-primary underline underline-offset-4"
                  data-testid={LOGIN.registerLink}>Criar conta</Link>
              </>
            ) : (
              <>Já tem conta?{" "}
                <Link to="/login" className="text-primary underline underline-offset-4"
                  data-testid={REGISTER.loginLink}>Entrar</Link>
              </>
            )}
          </p>
        </form>
      </div>
    </div>
  );
}
