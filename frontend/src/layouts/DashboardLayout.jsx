import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import Sidebar from '../components/Sidebar';

const PAGE_TITLES = {
  '/dashboard': 'Beranda',
  '/dashboard/peminjaman': 'Reservasi',
  '/dashboard/fasilitas': 'Kelola Ruangan',
  '/dashboard/pengajuan': 'Pengajuan',
  '/dashboard/pengguna': 'Pengguna',
  '/dashboard/profil': 'Pengaturan Profil',
};

export default function DashboardLayout() {
  const location = useLocation();
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  const pageTitle = PAGE_TITLES[location.pathname] || 'SIREVA';

  return (
    <div className="flex h-screen overflow-hidden bg-[#F9FAFB] font-sans text-slate-800">
      {/* SIDEBAR - kartu putih membulat */}
      <Sidebar collapsed={!isSidebarOpen} onRequestExpand={() => setIsSidebarOpen(true)} />

      {/* MAIN CONTENT AREA */}
      <div className="relative flex h-full flex-1 flex-col overflow-hidden">
        {/* Topbar */}
        <header className="z-10 flex h-16 shrink-0 items-center gap-3 px-4 pt-3">
          <button
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-orange-50 hover:text-orange-500"
            title={isSidebarOpen ? 'Ciutkan sidebar' : 'Buka sidebar'}
          >
            {isSidebarOpen ? <PanelLeftClose size={22} /> : <PanelLeftOpen size={22} />}
          </button>
          <h1 className="text-lg font-semibold text-[#1E293B]">{pageTitle}</h1>
        </header>

        {/* CONTENT RENDERER (Outlet) */}
        <main className="relative z-10 flex-1 overflow-y-auto px-6 pb-6 pt-2">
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
