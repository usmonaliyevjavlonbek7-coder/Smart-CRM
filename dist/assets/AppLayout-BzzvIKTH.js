var e=`import React, { useEffect, useMemo, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  BookOpen,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { useData } from '../../context/DataContext';
import { searchGlobalEntities } from '../../services/analyticsService';
import { getInitials } from '../../utils/formatters';
import { BrandLogo } from '../ui/BrandLogo';

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  end?: boolean;
}

const ADMIN_NAV: NavItem[] = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/teachers', label: "O'qituvchilar", icon: GraduationCap },
  { to: '/admin/groups', label: 'Guruhlar', icon: BookOpen },
  { to: '/admin/students', label: "O'quvchilar", icon: Users },
  { to: '/admin/attendance', label: 'Davomat monitoringi', icon: ClipboardCheck },
  { to: '/admin/schedule', label: 'Dars jadvali', icon: CalendarDays },
  { to: '/admin/reports', label: 'Hisobotlar', icon: BarChart3 },
  { to: '/admin/activity', label: 'Faoliyat tarixi', icon: Activity },
  { to: '/admin/settings', label: 'Sozlamalar', icon: Settings },
];

const TEACHER_NAV: NavItem[] = [
  { to: '/teacher', label: 'Bosh sahifa', icon: LayoutDashboard, end: true },
  { to: '/teacher/groups', label: 'Mening guruhlarim', icon: BookOpen },
  { to: '/teacher/students', label: "O'quvchilarim", icon: Users },
  { to: '/teacher/schedule', label: 'Dars jadvalim', icon: CalendarDays },
  { to: '/teacher/reports', label: 'Hisobotlarim', icon: BarChart3 },
];

export const AppLayout: React.FC = () => {
  const { db, session, logout } = useData();
  const navigate = useNavigate();
  const location = useLocation();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const searchRef = useRef<HTMLDivElement>(null);

  const navItems = session?.role === 'admin' ? ADMIN_NAV : TEACHER_NAV;

  // Hide bottom tab bar on group detail pages on mobile so sticky Attendance Save CTA sits cleanly
  const isGroupAttendanceRoute =
    /^\\/(admin|teacher)\\/groups\\/[^/]+$/.test(location.pathname);

  const mobileBottomItems = useMemo(() => {
    if (session?.role === 'admin') {
      return [
        ADMIN_NAV[0], // Dashboard
        ADMIN_NAV[2], // Guruhlar
        ADMIN_NAV[3], // O'quvchilar
        ADMIN_NAV[4], // Davomat
      ];
    }
    return [
      TEACHER_NAV[0], // Bosh sahifa
      TEACHER_NAV[1], // Guruhlar
      TEACHER_NAV[2], // O'quvchilar
      TEACHER_NAV[3], // Jadval
    ];
  }, [session?.role]);

  const currentPageTitle = useMemo(() => {
    const match = navItems.find((item) =>
      item.end ? location.pathname === item.to : location.pathname.startsWith(item.to)
    );
    if (match) return match.label;
    if (location.pathname.includes('/groups/')) return 'Guruh tafsilotlari';
    if (location.pathname.includes('/teachers/')) return "O'qituvchi profili";
    if (location.pathname.includes('/students/')) return "O'quvchi profili";
    return 'SMARTMIZ';
  }, [location.pathname, navItems]);

  const searchResults = useMemo(() => {
    if (!session || !searchQuery.trim()) {
      return { teachers: [], groups: [], students: [] };
    }
    return searchGlobalEntities(db, searchQuery, session.role, session.teacherId);
  }, [db, searchQuery, session]);

  const hasSearchResults =
    searchResults.teachers.length > 0 ||
    searchResults.groups.length > 0 ||
    searchResults.students.length > 0;

  useEffect(() => {
    setMobileMenuOpen(false);
    setSearchOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (!session) return null;

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const basePrefix = session.role === 'admin' ? '/admin' : '/teacher';

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside
        className={\`hidden lg:flex flex-col bg-[#0B1A33] text-slate-200 shrink-0 sticky top-0 h-screen transition-[width] duration-200 border-r border-slate-800/80 \${
          sidebarCollapsed ? 'w-[76px]' : 'w-[260px]'
        }\`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-white/10">
          <BrandLogo variant="light" collapsed={sidebarCollapsed} />
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            aria-label={sidebarCollapsed ? 'Yon panelni ochish' : 'Yon panelni yig‘ish'}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            {sidebarCollapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                title={sidebarCollapsed ? item.label : undefined}
                className={({ isActive }) =>
                  \`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap \${
                    isActive
                      ? 'bg-blue-600 text-white shadow-sm shadow-blue-950/40'
                      : 'text-slate-300 hover:text-white hover:bg-white/8'
                  } \${sidebarCollapsed ? 'justify-center px-0' : ''}\`
                }
              >
                <Icon className="w-[18px] h-[18px] shrink-0" />
                {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10">
          {!sidebarCollapsed ? (
            <div className="flex items-center gap-3 px-2 py-2 rounded-xl bg-white/5">
              <div className="w-9 h-9 rounded-xl bg-blue-600/90 text-white text-xs font-bold flex items-center justify-center shrink-0">
                {getInitials(session.fullName)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-white truncate">{session.fullName}</p>
                <p className="text-[11px] text-slate-400 truncate">
                  {session.role === 'admin' ? 'Administrator' : "O'qituvchi"}
                </p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                title="Chiqish"
                aria-label="Tizimdan chiqish"
                className="p-2 rounded-lg text-slate-400 hover:text-rose-300 hover:bg-white/10 transition-colors shrink-0"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleLogout}
              title="Tizimdan chiqish"
              aria-label="Tizimdan chiqish"
              className="w-full h-10 rounded-xl flex items-center justify-center text-slate-400 hover:text-rose-300 hover:bg-white/10 transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Sticky Top Header (48px mobile, 64px desktop) */}
        <header className="sticky top-0 z-30 h-12 lg:h-16 bg-white/95 backdrop-blur-md border-b border-slate-200 px-3 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Menyuni ochish"
              className="lg:hidden min-w-[40px] min-h-[40px] -ml-1 flex items-center justify-center rounded-xl text-slate-700 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-sm sm:text-base lg:text-lg font-bold text-slate-900 truncate">
              {currentPageTitle}
            </h1>
          </div>

          {/* Desktop & Mobile Global Search */}
          <div ref={searchRef} className="relative flex items-center gap-2">
            <div className="hidden sm:block w-64 md:w-80 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setSearchOpen(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchOpen(true);
                }}
                placeholder={
                  session.role === 'admin'
                    ? "O'qituvchi, guruh yoki o'quvchi qidirish..."
                    : "Guruh yoki o'quvchi qidirish..."
                }
                className="w-full h-9 pl-9 pr-8 rounded-xl bg-slate-100/80 border border-transparent text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-blue-500 focus:outline-none transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Tozalash"
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setSearchOpen((o) => !o)}
              aria-label="Qidirish"
              className="sm:hidden min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100"
            >
              <Search className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="hidden sm:inline-flex lg:hidden items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-slate-600 hover:bg-slate-100"
            >
              <LogOut className="w-4 h-4" />
              Chiqish
            </button>

            {/* Search Dropdown Results */}
            {searchOpen && (searchQuery.trim().length > 0 || window.innerWidth < 640) && (
              <div className="fixed sm:absolute left-3 right-3 sm:left-auto sm:right-0 top-14 sm:top-11 sm:w-96 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 overflow-hidden">
                <div className="sm:hidden p-2.5 border-b border-slate-100 flex items-center gap-2">
                  <Search className="w-4 h-4 text-slate-400 ml-1" />
                  <input
                    type="text"
                    autoFocus
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Qidirish..."
                    className="flex-1 text-sm text-slate-900 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setSearchOpen(false)}
                    className="p-1.5 text-slate-400"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                  {!searchQuery.trim() ? (
                    <p className="p-4 text-xs text-slate-500 text-center">
                      Qidirish uchun kamida 1 ta harf kiriting
                    </p>
                  ) : !hasSearchResults ? (
                    <p className="p-4 text-xs text-slate-500 text-center">
                      "{searchQuery}" bo'yicha natija topilmadi
                    </p>
                  ) : (
                    <>
                      {searchResults.teachers.length > 0 && (
                        <div className="p-2">
                          <p className="px-2.5 py-1 text-[11px] font-semibold text-slate-400">
                            O'qituvchilar
                          </p>
                          {searchResults.teachers.map((t) => (
                            <button
                              key={t.id}
                              type="button"
                              onClick={() => {
                                navigate(\`/admin/teachers/\${t.id}\`);
                                setSearchOpen(false);
                                setSearchQuery('');
                              }}
                              className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-slate-50 flex items-center justify-between gap-2"
                            >
                              <span className="text-sm font-medium text-slate-900 truncate">
                                {t.lastName} {t.firstName}
                              </span>
                              <span className="text-xs text-slate-500 truncate">
                                {t.specialization}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                      {searchResults.groups.length > 0 && (
                        <div className="p-2">
                          <p className="px-2.5 py-1 text-[11px] font-semibold text-slate-400">
                            Guruhlar
                          </p>
                          {searchResults.groups.map((g) => (
                            <button
                              key={g.id}
                              type="button"
                              onClick={() => {
                                navigate(\`\${basePrefix}/groups/\${g.id}\`);
                                setSearchOpen(false);
                                setSearchQuery('');
                              }}
                              className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-slate-50 flex items-center justify-between gap-2"
                            >
                              <span className="text-sm font-medium text-slate-900 truncate">
                                {g.name}
                              </span>
                              <span className="text-xs text-slate-500 truncate">{g.course}</span>
                            </button>
                          ))}
                        </div>
                      )}
                      {searchResults.students.length > 0 && (
                        <div className="p-2">
                          <p className="px-2.5 py-1 text-[11px] font-semibold text-slate-400">
                            O'quvchilar
                          </p>
                          {searchResults.students.map((s) => {
                            const grp = db.groups.find((g) => g.id === s.groupId);
                            return (
                              <button
                                key={s.id}
                                type="button"
                                onClick={() => {
                                  if (session.role === 'admin') {
                                    navigate(\`/admin/students/\${s.id}\`);
                                  } else if (s.groupId) {
                                    navigate(\`/teacher/groups/\${s.groupId}\`);
                                  }
                                  setSearchOpen(false);
                                  setSearchQuery('');
                                }}
                                className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-slate-50 flex items-center justify-between gap-2"
                              >
                                <span className="text-sm font-medium text-slate-900 truncate">
                                  {s.lastName} {s.firstName}
                                </span>
                                <span className="text-xs text-slate-500 truncate">
                                  {grp?.name || 'Guruhsiz'}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        </header>

        {/* Main Viewport */}
        <main
          className={\`flex-1 w-full max-w-[1400px] mx-auto px-3.5 sm:px-6 lg:px-8 py-5 sm:py-6 \${
            isGroupAttendanceRoute ? 'pb-28 lg:pb-8' : 'pb-20 lg:pb-8'
          }\`}
        >
          <Outlet />
        </main>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[2px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] bg-[#0B1A33] text-slate-100 h-full flex flex-col shadow-2xl z-10">
            <div className="h-14 px-4 flex items-center justify-between border-b border-white/10">
              <BrandLogo variant="light" />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Yopish"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-4 py-3 border-b border-white/10">
              <p className="text-sm font-semibold text-white truncate">{session.fullName}</p>
              <p className="text-xs text-slate-400 mt-0.5">
                {session.role === 'admin' ? 'Administrator' : "O'qituvchi"} · @{session.username}
              </p>
            </div>

            <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      \`flex items-center gap-3 px-3.5 min-h-[44px] rounded-xl text-sm font-medium transition-colors \${
                        isActive
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-300 hover:text-white hover:bg-white/10'
                      }\`
                    }
                  >
                    <Icon className="w-[18px] h-[18px] shrink-0" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>

            <div className="p-3 border-t border-white/10">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-rose-500/15 text-rose-200 hover:bg-rose-500/25 text-sm font-medium flex items-center gap-2.5 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Tizimdan chiqish
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Tab Bar (56px, hidden on attendance marking view to keep sticky cap <=15%) */}
      {!isGroupAttendanceRoute && (
        <nav
          aria-label="Tezkor navigatsiya"
          className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
        >
          <div className="grid grid-cols-4 h-14">
            {mobileBottomItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    \`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors \${
                      isActive ? 'text-blue-600' : 'text-slate-500 hover:text-slate-800'
                    }\`
                  }
                >
                  <Icon className="w-5 h-5" />
                  <span className="truncate max-w-[76px]">{item.label.split(' ')[0]}</span>
                </NavLink>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
};
`;export{e as default};