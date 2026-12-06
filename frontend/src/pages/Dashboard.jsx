import { useState, useEffect, useContext } from "react";
import { Link } from "react-router-dom";
import { AuthContext } from "../context/context";
import api from "../lib/axios";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard,
  Users,
  CalendarCheck,
  Clock,
  ArrowUpRight,
  AlertCircle,
  X,
  Ban,
} from "lucide-react";

export default function Dashboard() {
  const { user } = useContext(AuthContext);
  const [stats, setStats] = useState({
    active_facilities: 0,
    inactive_facilities: 0,
    total_users: 0,
    active_bookings: 0,
    pending_bookings: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [errorText, setErrorText] = useState("");

  const userRoles = user?.roles || [];
  const isAdmin = userRoles.includes("Admin");
  const isPetugas = userRoles.includes("Petugas");

  useEffect(() => {
    let isMounted = true;

    const fetchStats = async () => {
      try {
        const res = await api.get("/dashboard-stats");
        if (isMounted) {
          setStats({
            active_facilities:
              res.data.active_facilities ?? res.data.total_facilities ?? 0,
            inactive_facilities: res.data.inactive_facilities ?? 0,
            total_users: res.data.total_users ?? 0,
            active_bookings: res.data.active_bookings ?? 0,
            pending_bookings: res.data.pending_bookings ?? 0,
          });
        }
      } catch (err) {
        if (isMounted) {
          setErrorText(
            err.response?.data?.message ||
              "Gagal memuat ringkasan data dashboard.",
          );
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchStats();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!errorText) return;
    const timer = setTimeout(() => setErrorText(""), 4000);
    return () => clearTimeout(timer);
  }, [errorText]);

  const cards = isAdmin
    ? [
        {
          title: "Fasilitas Aktif",
          value: stats.active_facilities,
          subtitle: "Ruangan siap digunakan",
          icon: LayoutDashboard,
          valueColor: "text-blue-600",
          iconBg: "bg-blue-50 text-blue-600",
          to: "/dashboard/fasilitas",
        },
        {
          title: "Fasilitas Non-Aktif",
          value: stats.inactive_facilities,
          subtitle: "Tidak tersedia sementara",
          icon: Ban,
          valueColor: "text-slate-600",
          iconBg: "bg-slate-100 text-slate-600",
          to: "/dashboard/fasilitas",
        },
        {
          title: "Total Pengguna",
          value: stats.total_users,
          subtitle: "Akun terdaftar di sistem",
          icon: Users,
          valueColor: "text-indigo-600",
          iconBg: "bg-indigo-50 text-indigo-600",
          to: "/dashboard/pengguna",
        },
        {
          title: "Peminjaman Aktif",
          value: stats.active_bookings,
          subtitle: "Disetujui & belum selesai",
          icon: CalendarCheck,
          valueColor: "text-emerald-600",
          iconBg: "bg-emerald-50 text-emerald-600",
          to: "/dashboard/monitoring",
        },
        {
          title: "Menunggu Persetujuan",
          value: stats.pending_bookings,
          subtitle: "Antrean verifikasi petugas",
          icon: Clock,
          valueColor: "text-orange-500",
          iconBg: "bg-orange-50 text-orange-500",
        },
      ]
    : isPetugas
      ? [
          {
            title: "Fasilitas Aktif",
            value: stats.active_facilities,
            subtitle:
              stats.inactive_facilities > 0
                ? `Siap digunakan • ${stats.inactive_facilities} nonaktif`
                : "Semua fasilitas aktif",
            icon: LayoutDashboard,
            valueColor: "text-blue-600",
            iconBg: "bg-blue-50 text-blue-600",
          },
          {
            title: "Peminjaman Aktif",
            value: stats.active_bookings,
            subtitle: "Disetujui & belum selesai",
            icon: CalendarCheck,
            valueColor: "text-emerald-600",
            iconBg: "bg-emerald-50 text-emerald-600",
            to: "/dashboard/monitoring",
          },
          {
            title: "Menunggu Persetujuan",
            value: stats.pending_bookings,
            subtitle: "Perlu segera ditinjau",
            icon: Clock,
            valueColor: "text-orange-500",
            iconBg: "bg-orange-50 text-orange-500",
            to: "/dashboard/pengajuan",
          },
        ]
      : [
          {
            title: "Fasilitas Tersedia",
            value: stats.active_facilities,
            subtitle: "Ruangan dapat dipinjam",
            icon: LayoutDashboard,
            valueColor: "text-blue-600",
            iconBg: "bg-blue-50 text-blue-600",
            to: "/dashboard/reservasi",
          },
          {
            title: "Peminjaman Aktif Saya",
            value: stats.active_bookings,
            subtitle: "Disetujui & terjadwal",
            icon: CalendarCheck,
            valueColor: "text-emerald-600",
            iconBg: "bg-emerald-50 text-emerald-600",
            to: "/dashboard/riwayat",
          },
          {
            title: "Menunggu Persetujuan",
            value: stats.pending_bookings,
            subtitle: "Dalam antrean verifikasi",
            icon: Clock,
            valueColor: "text-orange-500",
            iconBg: "bg-orange-50 text-orange-500",
            to: "/dashboard/riwayat",
          },
        ];

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-6xl"
      >
        {/* HEADER */}
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold text-[#1E293B] mb-2 tracking-tight">
            Dashboard Utama
          </h1>
          <p className="text-slate-500">
            Selamat Datang,{" "}
            <span className="text-orange-500 font-bold">{user?.name}</span>.
          </p>
        </div>

        {/* KARTU STATISTIK */}
        <div
          className={`grid grid-cols-1 ${
            isAdmin
              ? "sm:grid-cols-2 xl:grid-cols-3 gap-5"
              : "md:grid-cols-3 gap-6"
          }`}
        >
          {cards.map((card, index) => {
            const Icon = card.icon;
            const content = (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className={`bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between gap-4 h-full ${
                  card.to
                    ? "hover:border-orange-200 hover:shadow-md transition-all group"
                    : ""
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1 mb-1">
                    <p className="text-sm font-bold text-slate-600 truncate">
                      {card.title}
                    </p>
                    {card.to && (
                      <ArrowUpRight
                        size={14}
                        className="text-slate-400 group-hover:text-orange-500 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform shrink-0"
                      />
                    )}
                  </div>

                  {isLoading ? (
                    <div className="h-9 w-14 bg-slate-200 rounded-lg animate-pulse my-1" />
                  ) : (
                    <p
                      className={`text-3xl font-extrabold tracking-tight ${card.valueColor}`}
                    >
                      {card.value}
                    </p>
                  )}

                  <p className="text-xs text-slate-400 font-medium mt-1.5 truncate">
                    {card.subtitle}
                  </p>
                </div>

                <div
                  className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${card.iconBg}`}
                >
                  <Icon size={24} />
                </div>
              </motion.div>
            );

            return card.to ? (
              <Link
                key={card.title}
                to={card.to}
                className="block focus:outline-none focus:ring-2 focus:ring-orange-500 rounded-2xl"
              >
                {content}
              </Link>
            ) : (
              <div key={card.title}>{content}</div>
            );
          })}
        </div>
      </motion.div>

      {/* TOAST ERROR */}
      <AnimatePresence>
        {errorText && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            role="alert"
            aria-live="polite"
            className="fixed bottom-6 right-6 z-50 flex items-center justify-between gap-4 min-w-[300px] max-w-md px-4 py-3.5 rounded-xl bg-[#1E293B] text-white shadow-2xl shadow-slate-900/30 border border-slate-700/60"
          >
            <div className="flex items-center gap-3">
              <AlertCircle
                size={22}
                strokeWidth={2.2}
                className="fill-rose-500 text-[#1E293B] shrink-0"
              />
              <span className="text-sm font-medium tracking-wide">
                {errorText}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setErrorText("")}
              className="text-slate-400 hover:text-white p-1 rounded-lg transition-colors shrink-0"
              aria-label="Tutup notifikasi"
            >
              <X size={18} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
