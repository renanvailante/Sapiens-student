import React from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { LogOut, LayoutDashboard, BookOpenText, ScanLine, Infinity as InfinityIcon } from "lucide-react";
import { NAV } from "@/constants/testIds";

export default function AppLayout() {
  const { user, logout } = useAuth();
  const nav = useNavigate();

  const link = "px-3 py-1.5 text-sm rounded-sm hover:bg-secondary transition-colors flex items-center gap-2";
  const active = "bg-secondary text-foreground";

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-border bg-card/60 backdrop-blur sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">
          <NavLink to="/dashboard" data-testid={NAV.brand} className="flex items-baseline gap-2">
            <span className="serif text-2xl leading-none">Sapiens</span>
            <span className="mono text-[10px] uppercase tracking-widest text-muted-foreground">app 1</span>
          </NavLink>

          <nav className="flex items-center gap-1">
            <NavLink to="/dashboard" data-testid={NAV.dashboardLink}
              className={({isActive}) => `${link} ${isActive?active:""}`}>
              <LayoutDashboard className="w-3.5 h-3.5" /> Painel
            </NavLink>
            <NavLink to="/provas" data-testid={NAV.provasLink}
              className={({isActive}) => `${link} ${isActive?active:""}`}>
              <BookOpenText className="w-3.5 h-3.5" /> Provas
            </NavLink>
            <NavLink to="/correcao" data-testid={NAV.correcaoLink}
              className={({isActive}) => `${link} ${isActive?active:""}`}>
              <ScanLine className="w-3.5 h-3.5" /> Correção
            </NavLink>
            <NavLink to="/feed" data-testid={NAV.feedLink}
              className={({isActive}) => `${link} ${isActive?active:""}`}>
              <InfinityIcon className="w-3.5 h-3.5" /> Feed
            </NavLink>
          </nav>

          <div className="flex items-center gap-3">
            {user && (
              <div className="text-right leading-tight" data-testid={NAV.userBadge}>
                <div className="text-sm">{user.name}</div>
                <div className="mono text-[10px] text-muted-foreground">{user.student_id}</div>
              </div>
            )}
            <Button variant="ghost" size="sm" data-testid={NAV.logoutButton}
              onClick={() => { logout(); nav("/login"); }}>
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-border py-6 mt-12">
        <div className="max-w-6xl mx-auto px-6 flex justify-between text-xs text-muted-foreground">
          <div className="mono uppercase tracking-widest">sapiens · aluno</div>
          <div>Fonte única de questões: <span className="mono">Firestore/items</span> · sync tempo-real por prova</div>
        </div>
      </footer>
    </div>
  );
}
