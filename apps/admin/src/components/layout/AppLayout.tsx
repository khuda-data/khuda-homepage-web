import { Link, Outlet, useLocation, useMatch, useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import { ArrowLeft, LogOut } from "lucide-react";
import { useAuth } from "@/auth/AuthContext";

export const AppLayout = () => {
  const { logout, isSuper, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  // 지원서 상세와 면접 페이지에서는 헤더를 "뒤로 가기"로 바꾼다.
  const detail = useMatch("/applications/:id");
  const interview = useMatch("/applications/:id/interview");
  const backTo = interview ? `/applications/${interview.params.id}` : detail ? "/applications" : null;
  const backLabel = interview ? "지원서로" : "목록으로";

  const navItems = [
    { to: "/applications", label: "지원서" },
    ...(isSuper ? [{ to: "/rankings", label: "종합 순위" }] : []),
  ];

  return (
    <div className="min-h-screen bg-muted">
      <header className="sticky top-0 z-10 flex h-16 items-center justify-between gap-3 border-b border-border bg-background px-4 sm:px-6">
        {backTo ? (
          <button
            onClick={() => navigate(backTo)}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
            {backLabel}
          </button>
        ) : (
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <img src="/images/logos/khuda-icon.png" alt="KHUDA" className="h-7 w-7" />
              <span className="hidden text-base font-bold sm:inline">KHUDA 리크루팅</span>
            </div>
            {navItems.length > 1 && (
              <nav className="flex gap-1">
                {navItems.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={cn(
                      "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                      location.pathname.startsWith(item.to)
                        ? "bg-muted text-foreground"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
            )}
          </div>
        )}
        <div className="flex items-center gap-2">
          {user?.name && <span className="hidden text-sm text-muted-foreground sm:inline">{user.name}</span>}
          <button
            onClick={logout}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <LogOut className="size-4" />
            로그아웃
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        <Outlet />
      </main>
    </div>
  );
};
