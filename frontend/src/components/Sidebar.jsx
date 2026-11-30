import { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Home,
  BookCheck,
  LayoutGrid,
  BookOpenCheck,
  Users,
  Settings,
  LifeBuoy,
  Search,
  ChevronDown,
  LogOut,
  UserRound,
} from 'lucide-react';
import { AuthContext } from '../context/context';
import api from '../lib/axios';

// Menu utama, difilter berdasarkan role user yang login.
// badge: 'pending' = jumlah peminjaman berstatus pending dari /dashboard-stats
// (untuk Mahasiswa/Dosen: milik sendiri, untuk Petugas: semua yang menunggu diproses).
const MAIN_MENUS = [
  { name: 'Beranda', path: '/dashboard', icon: Home, roles: ['Admin', 'Petugas', 'Mahasiswa', 'Dosen'] },
  { name: 'Reservasi', path: '/dashboard/peminjaman', icon: BookCheck, roles: ['Mahasiswa', 'Dosen'], badge: 'pending' },
  { name: 'Kelola Ruangan', path: '/dashboard/fasilitas', icon: LayoutGrid, roles: ['Admin'] },
  { name: 'Pengajuan', path: '/dashboard/pengajuan', icon: BookOpenCheck, roles: ['Petugas'], badge: 'pending' },
  { name: 'Pengguna', path: '/dashboard/pengguna', icon: Users, roles: ['Admin'] },
];

const BOTTOM_MENUS = [
  { name: 'Pengaturan', path: '/dashboard/profil', icon: Settings },
  { name: 'Bantuan', action: 'help', icon: LifeBuoy },
];

function NavItem({ item, isActive, collapsed, badgeCount, onClick }) {
  const Icon = item.icon;
  const base =
    'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-orange-400';
  const state = isActive
    ? 'bg-orange-400/10 text-white font-semibold shadow-[inset_3px_0_0_#FB923C]'
    : 'text-slate-300 hover:bg-white/5 hover:text-white';

  const content = (
    <>
      <Icon size={20} strokeWidth={1.8} className={`shrink-0 ${isActive ? 'text-orange-400' : 'text-slate-400 group-hover:text-slate-200'}`} />
      {!collapsed && <span className="flex-1 truncate">{item.name}</span>}
      {badgeCount > 0 && (
        <span
          className={
            collapsed
              ? 'absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-orange-400'
              : 'min-w-[20px] rounded-md bg-orange-400 px-1.5 py-0.5 text-center text-[11px] font-bold leading-none text-[#1E293B]'
          }
        >
          {!collapsed && (badgeCount > 99 ? '99+' : badgeCount)}
        </span>
      )}
      {collapsed && (
        <span className="pointer-events-none absolute left-full ml-3 whitespace-nowrap rounded-md bg-slate-900 px-2 py-1 text-xs font-medium text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
          {item.name}
        </span>
      )}
    </>
  );

  if (item.path) {
    return (
      <Link to={item.path} className={`${base} ${state} ${collapsed ? 'justify-center' : ''}`} title={collapsed ? item.name : undefined}>
        {content}
      </Link>
    );
  }
  return (
    <button type="button" onClick={onClick} className={`${base} ${state} w-full text-left ${collapsed ? 'justify-center' : ''}`}>
      {content}
    </button>
  );
}

export default function Sidebar({ collapsed = false, onRequestExpand }) {
  const { user, logout } = useContext(AuthContext);
  const location = useLocation();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [brandOpen, setBrandOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const searchRef = useRef(null);
  const brandRef = useRef(null);
  const expandRef = useRef(onRequestExpand);

  useEffect(() => {
    expandRef.current = onRequestExpand;
  }, [onRequestExpand]);

  const focusSearch = () => {
    if (collapsed && expandRef.current) {
      expandRef.current();
      setTimeout(() => searchRef.current?.focus(), 250);
    } else {
      searchRef.current?.focus();
    }
  };
  const focusSearchRef = useRef(focusSearch);
  useEffect(() => {
    focusSearchRef.current = focusSearch;
  });

  const userRoles = useMemo(() => user?.roles || [], [user]);
  const roleLabel = userRoles[0] || 'User';

  const menus = useMemo(
    () => MAIN_MENUS.filter((m) => m.roles.some((r) => userRoles.includes(r))),
    [userRoles]
  );

  const filteredMenus = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return menus;
    return menus.filter((m) => m.name.toLowerCase().includes(q));
  }, [menus, query]);

  const filteredBottom = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return BOTTOM_MENUS;
    return BOTTOM_MENUS.filter((m) => m.name.toLowerCase().includes(q));
  }, [query]);

  // Ambil jumlah peminjaman pending untuk badge. Diperbarui tiap pindah halaman.
  useEffect(() => {
    const needsBadge = menus.some((m) => m.badge === 'pending');
    if (!needsBadge) return;
    let cancelled = false;
    api
      .get('/dashboard-stats')
      .then((res) => {
        if (!cancelled) setPendingCount(res.data?.pending_bookings ?? 0);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [menus, location.pathname]);

  // Shortcut "/" untuk fokus ke kolom pencarian, Esc untuk keluar.
  useEffect(() => {
    const onKey = (e) => {
      const tag = document.activeElement?.tagName;
      const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || document.activeElement?.isContentEditable;
      if (e.key === '/' && !typing) {
        e.preventDefault();
        focusSearchRef.current();
      }
      if (e.key === 'Escape') {
        setBrandOpen(false);
        setHelpOpen(false);
        if (document.activeElement === searchRef.current) {
          setQuery('');
          searchRef.current?.blur();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Tutup dropdown brand saat klik di luar.
  useEffect(() => {
    if (!brandOpen) return;
    const onClick = (e) => {
      if (brandRef.current && !brandRef.current.contains(e.target)) setBrandOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [brandOpen]);

  const handleSearchKeyDown = (e) => {
    if (e.key === 'Enter') {
      const first = [...filteredMenus, ...filteredBottom].find((m) => m.path);
      if (first) {
        navigate(first.path);
        setQuery('');
        searchRef.current?.blur();
      }
    }
  };

  const handleLogout = async () => {
    setBrandOpen(false);
    await logout();
    navigate('/login');
  };

  const isActive = (path) => location.pathname === path;
  const initial = user?.name?.charAt(0)?.toUpperCase() || '?';

  return (
    <motion.aside
      initial={false}
      animate={{ width: collapsed ? 88 : 288 }}
      transition={{ type: 'spring', stiffness: 260, damping: 30 }}
      className="relative z-20 m-3 flex h-[calc(100vh-1.5rem)] shrink-0 flex-col rounded-3xl bg-[#1E293B] shadow-[0_8px_30px_rgba(15,23,42,0.18)]"
    >
      {/* Brand */}
      <div ref={brandRef} className={`relative px-5 pt-6 pb-4 ${collapsed ? 'px-3' : ''}`}>
        <button
          type="button"
          onClick={() => setBrandOpen((v) => !v)}
          className={`flex w-full items-center gap-3 rounded-xl p-1 text-left transition-colors hover:bg-white/5 ${collapsed ? 'justify-center' : ''}`}
          aria-haspopup="menu"
          aria-expanded={brandOpen}
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-50 shadow-sm">
            <img
              src="/favicon.svg"
              alt=""
              className="h-6 w-6 object-contain"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
          </span>
          {!collapsed && (
            <>
              <span className="flex-1 truncate text-lg font-bold tracking-tight text-white">SIREVA</span>
              <ChevronDown size={18} className={`text-slate-400 transition-transform ${brandOpen ? 'rotate-180' : ''}`} />
            </>
          )}
        </button>

        <AnimatePresence>
          {brandOpen && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.12 }}
              role="menu"
              className={`absolute z-30 mt-2 w-56 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg ${collapsed ? 'left-3' : 'left-5'}`}
            >
              <div className="px-3 py-2">
                <p className="text-xs text-slate-500">Sistem Reservasi Fasilitas</p>
                <p className="text-sm font-semibold text-slate-800">Masuk sebagai {roleLabel}</p>
              </div>
              <div className="my-1 h-px bg-slate-100" />
              <Link
                to="/dashboard/profil"
                onClick={() => setBrandOpen(false)}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-100"
              >
                <UserRound size={16} /> Profil saya
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-rose-600 hover:bg-rose-50"
              >
                <LogOut size={16} /> Keluar
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Search */}
      <div className={`pb-4 ${collapsed ? 'px-3' : 'px-5'}`}>
        {collapsed ? (
          <button
            type="button"
            title="Cari menu (/)"
            onClick={focusSearch}
            className="flex h-11 w-full items-center justify-center rounded-xl border border-slate-700 bg-white/5 text-slate-300 hover:bg-white/10"
          >
            <Search size={18} />
          </button>
        ) : null}
        <label
          className={`flex h-11 items-center gap-2 rounded-xl border border-slate-700 bg-white/5 px-3 transition focus-within:border-orange-400 focus-within:ring-2 focus-within:ring-orange-400/20 ${collapsed ? 'sr-only' : ''}`}
        >
          <Search size={18} className="shrink-0 text-slate-400" />
          <input
            ref={searchRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleSearchKeyDown}
            placeholder="Cari menu..."
            className="min-w-0 flex-1 bg-transparent text-[15px] text-white placeholder:text-slate-400 focus:outline-none"
          />
          <kbd className="rounded-md border border-slate-600 bg-slate-700/60 px-1.5 py-0.5 font-mono text-xs text-slate-300">/</kbd>
        </label>
      </div>

      {/* Menu utama */}
      <nav className={`flex flex-1 flex-col gap-1 overflow-y-auto ${collapsed ? 'px-3' : 'px-5'}`}>
        {filteredMenus.map((item) => (
          <NavItem
            key={item.path}
            item={item}
            collapsed={collapsed}
            isActive={isActive(item.path)}
            badgeCount={item.badge === 'pending' ? pendingCount : 0}
          />
        ))}
        {filteredMenus.length === 0 && filteredBottom.length === 0 && !collapsed && (
          <p className="px-3 py-2 text-sm text-slate-400">Menu tidak ditemukan.</p>
        )}
      </nav>

      {/* Menu bawah */}
      <div className={`flex flex-col gap-1 pb-3 pt-3 ${collapsed ? 'px-3' : 'px-5'}`}>
        {filteredBottom.map((item) => (
          <NavItem
            key={item.name}
            item={item}
            collapsed={collapsed}
            isActive={item.path ? isActive(item.path) : helpOpen}
            onClick={item.action === 'help' ? () => setHelpOpen((v) => !v) : undefined}
          />
        ))}

        <AnimatePresence>
          {helpOpen && !collapsed && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="mt-1 rounded-xl bg-orange-50 p-3 text-xs leading-relaxed text-[#1E293B]">
                Ada kendala saat reservasi? Hubungi petugas pengelola fasilitas kampus, atau cek status pengajuan di menu{' '}
                <span className="font-semibold">Reservasi</span>.
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* User */}
      <div className={`${collapsed ? 'px-3' : 'px-5'} pb-5`}>
        <div className="mb-4 h-px bg-slate-700" />
        <Link
          to="/dashboard/profil"
          title={collapsed ? `${user?.name ?? ''}\n${user?.email ?? ''}` : undefined}
          className={`flex items-center gap-3 rounded-xl p-1 transition-colors hover:bg-white/5 ${collapsed ? 'justify-center' : ''}`}
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-orange-400 text-base font-extrabold text-[#1E293B] shadow-sm">
            {initial}
          </span>
          {!collapsed && (
            <span className="min-w-0">
              <span className="block truncate text-[15px] font-semibold text-white">{user?.name}</span>
              <span className="block truncate text-xs text-slate-400">{user?.email}</span>
            </span>
          )}
        </Link>
      </div>
    </motion.aside>
  );
}
