import { useContext, useState, useEffect, useRef } from "react";
import { AuthContext } from "../context/context";
import { Outlet, Link, useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Home,
  User,
  LayoutDashboard,
  Users,
  LogOut,
  Menu,
  BookCheck,
  BookOpenCheck,
  BookSearch,
  Search,
  ShieldUser,
  Radar,
} from "lucide-react";

const ROLE_BADGE_STYLES = {
  Admin: "bg-rose-50 text-rose-600 border border-rose-100",
  Petugas: "bg-orange-50 text-orange-600 border border-orange-100",
  Mahasiswa: "bg-sky-50 text-sky-600 border border-sky-100",
  Dosen: "bg-emerald-50 text-emerald-600 border border-emerald-100",
};

export default function DashboardLayout() {
  const { user, logout } = useContext(AuthContext);
  const location = useLocation();
  const navigate = useNavigate();

  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [menuSearch, setMenuSearch] = useState("");
  const searchInputRef = useRef(null);

  useEffect(() => {
    const handleKeyDown = (e) => {
      const tag = document.activeElement?.tagName;
      const isTyping =
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        document.activeElement?.isContentEditable;

      if (e.key === "/" && !isTyping) {
        e.preventDefault();
        setIsSidebarOpen(true);
        setTimeout(() => searchInputRef.current?.focus(), 50);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const allMenus = [
    {
      name: "Beranda",
      path: "/dashboard",
      icon: Home,
      roles: ["Admin", "Petugas", "Mahasiswa", "Dosen"],
    },
    {
      name: "Reservasi",
      path: "/dashboard/reservasi",
      icon: BookCheck,
      roles: ["Mahasiswa", "Dosen"],
    },
    {
      name: "Riwayat",
      path: "/dashboard/riwayat",
      icon: BookSearch,
      roles: ["Mahasiswa", "Dosen"],
    },
    {
      name: "Kelola Fasilitas",
      path: "/dashboard/fasilitas",
      icon: LayoutDashboard,
      roles: ["Admin"],
    },
    {
      name: "Pengajuan",
      path: "/dashboard/pengajuan",
      icon: BookOpenCheck,
      roles: ["Petugas"],
    },
    {
      name: "Monitoring",
      path: "/dashboard/monitoring",
      icon: Radar,
      roles: ["Admin", "Petugas"],
    },
    {
      name: "Profil",
      path: "/dashboard/profil",
      icon: User,
      roles: ["Admin", "Petugas", "Mahasiswa", "Dosen"],
    },
    {
      name: "Pengguna",
      path: "/dashboard/pengguna",
      icon: Users,
      roles: ["Admin"],
    },
  ];

  const userRoles = user?.roles || [];
  const currentRole = userRoles[0] || "User";
  const roleBadgeStyle =
    ROLE_BADGE_STYLES[currentRole] ||
    "bg-slate-100 text-slate-600 border border-slate-200";

  const filteredMenus = allMenus.filter((menu) => {
    const matchesRole = menu.roles.some((role) => userRoles.includes(role));
    const matchesQuery = menu.name
      .toLowerCase()
      .includes(menuSearch.trim().toLowerCase());
    return matchesRole && matchesQuery;
  });

  return (
    <div className="flex h-screen bg-[#F8FAFC] text-slate-800 font-sans overflow-hidden">
      {/* SIDEBAR - Deep Navy Palette */}
      <motion.aside
        initial={{ width: 260 }}
        animate={{ width: isSidebarOpen ? 260 : 80 }}
        transition={{ duration: 0.2 }}
        className="bg-[#1E293B] border-r border-slate-800 flex flex-col h-full z-20 shrink-0 shadow-xl"
      >
        {/* Header Brand */}
        <div
          className={`px-4 pt-5 pb-3 flex items-center gap-3 ${
            isSidebarOpen ? "justify-start" : "justify-center"
          }`}
        >
          <div className="w-9 h-9 rounded-xl bg-slate-800/90 border border-slate-700/80 flex items-center justify-center shrink-0">
            <img
              src="/sireva-logo-sidebar.svg"
              alt="SIREVA"
              className="h-6 w-6 object-contain"
              onError={(e) => (e.target.style.display = "none")}
            />
          </div>
          {isSidebarOpen && (
            <h2 className="text-lg font-extrabold text-white tracking-tight truncate">
              SIREVA ⚡
            </h2>
          )}
        </div>

        {/* Kolom Pencarian Menu */}
        <div className="px-3 pb-3">
          {isSidebarOpen ? (
            <div className="relative flex items-center">
              <Search
                size={16}
                className="absolute left-3 text-slate-400 pointer-events-none"
              />
              <input
                ref={searchInputRef}
                type="text"
                value={menuSearch}
                onChange={(e) => setMenuSearch(e.target.value)}
                placeholder="Cari menu..."
                aria-label="Cari menu navigasi"
                className="w-full bg-slate-800/80 text-slate-100 placeholder:text-slate-400 text-sm font-medium border border-slate-700/80 rounded-xl py-2 pl-9 pr-8 focus:bg-slate-800 focus:border-orange-400 focus:ring-2 focus:ring-orange-400/20 outline-none transition-all"
              />
              {menuSearch ? (
                <button
                  type="button"
                  onClick={() => setMenuSearch("")}
                  aria-label="Hapus pencarian"
                  className="absolute right-2.5 text-xs font-bold text-slate-400 hover:text-white px-1"
                >
                  ×
                </button>
              ) : (
                <kbd className="absolute right-2.5 text-[11px] font-semibold text-slate-400 bg-slate-900/70 border border-slate-700 rounded-md px-1.5 py-0.5 pointer-events-none">
                  /
                </kbd>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setIsSidebarOpen(true);
                setTimeout(() => searchInputRef.current?.focus(), 50);
              }}
              title="Cari menu (/)"
              aria-label="Cari menu"
              className="w-full flex items-center justify-center p-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 text-slate-400 hover:text-orange-400 border border-slate-700/80 transition-colors"
            >
              <Search size={18} />
            </button>
          )}
        </div>

        {/* Daftar Menu Navigasi */}
        <nav className="flex-1 overflow-y-auto py-1 flex flex-col gap-1.5 px-3">
          {filteredMenus.length === 0 && isSidebarOpen ? (
            <p className="text-xs text-slate-400 text-center py-6 font-medium">
              Menu tidak ditemukan.
            </p>
          ) : (
            filteredMenus.map((menu) => {
              const isActive = location.pathname === menu.path;
              const Icon = menu.icon;

              return (
                <Link
                  key={menu.name}
                  to={menu.path}
                  title={!isSidebarOpen ? menu.name : undefined}
                  className={`group flex items-center gap-3.5 px-3 py-2.5 rounded-xl text-sm transition-all duration-150 ${
                    !isSidebarOpen ? "justify-center" : ""
                  } ${
                    isActive
                      ? "bg-orange-400/15 text-orange-400 font-bold"
                      : "text-slate-300 hover:bg-slate-800/80 hover:text-white font-medium"
                  }`}
                >
                  <Icon
                    size={19}
                    className={`shrink-0 transition-colors ${
                      isActive
                        ? "text-orange-400"
                        : "text-slate-400 group-hover:text-slate-200"
                    }`}
                  />
                  {isSidebarOpen && (
                    <span className="truncate">{menu.name}</span>
                  )}
                </Link>
              );
            })
          )}
        </nav>

        {/* Bagian Bawah: Profil Ringkas & Keluar */}
        <div className="p-3 border-t border-slate-700/60 space-y-1.5">
          <Link
            to="/dashboard/profil"
            title={!isSidebarOpen ? user?.name || "Profil" : undefined}
            className={`flex items-center gap-3 p-2 rounded-xl hover:bg-slate-800/80 transition-colors ${
              !isSidebarOpen ? "justify-center" : ""
            }`}
          >
            <div className="w-9 h-9 rounded-full bg-orange-400 flex items-center justify-center text-[#1E293B] text-sm font-extrabold shrink-0 shadow-sm">
              {user?.name?.charAt(0).toUpperCase() || "U"}
            </div>
            {isSidebarOpen && (
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-white truncate leading-tight">
                  {user?.name}
                </p>
                <p className="text-xs text-slate-400 truncate mt-0.5">
                  {user?.email || user?.roles?.[0] || "User"}
                </p>
              </div>
            )}
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            title={!isSidebarOpen ? "Keluar" : undefined}
            className={`flex items-center gap-3.5 px-3 py-2.5 w-full rounded-xl text-sm font-semibold text-slate-300 hover:bg-rose-500/15 hover:text-rose-400 transition-colors ${
              !isSidebarOpen ? "justify-center" : ""
            }`}
          >
            <LogOut size={19} className="shrink-0" />
            {isSidebarOpen && <span>Keluar</span>}
          </button>
        </div>
      </motion.aside>

      {/* MAIN CONTENT AREA */}
      <div className="flex-1 flex flex-col h-full relative overflow-hidden">
        {/* Topbar - Putih bersih */}
        <header className="h-16 bg-white/80 backdrop-blur-sm border-b border-slate-200/80 flex items-center px-6 z-10 justify-between">
          <button
            type="button"
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            aria-label="Buka atau tutup sidebar"
            className="text-slate-500 hover:text-orange-600 transition-colors p-2 rounded-xl hover:bg-orange-50"
          >
            <Menu size={22} />
          </button>

          <span
            className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${roleBadgeStyle}`}
          >
            <ShieldUser size={15} aria-hidden="true" />
            {currentRole}
          </span>
        </header>

        {/* CONTENT RENDERER (Outlet) */}
        <main className="flex-1 overflow-y-auto p-6 z-10 relative">
          <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-[0.03] pointer-events-none"></div>

          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3 }}
              className="relative z-10"
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
