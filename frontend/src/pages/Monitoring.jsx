import { useState, useEffect } from "react";
import api from "../lib/axios";
import { motion, AnimatePresence } from "framer-motion";
import {
  Calendar,
  Clock,
  AlertCircle,
  CheckCircle,
  CheckCircle2,
  EyeDashed,
  X,
  FileText,
  User,
  Phone,
  IdCard,
} from "lucide-react";

const getRole = (b) => b.user?.roles?.[0]?.name ?? "Tanpa Role";

const ROLE_BADGE = {
  Mahasiswa: "bg-sky-50 text-sky-700 border border-sky-100",
  Dosen: "bg-emerald-50 text-emerald-700 border border-emerald-100",
};
const DEFAULT_BADGE = "bg-slate-100 text-slate-600 border border-slate-200";

const getLocalDateString = (dateInput) => {
  if (!dateInput) return "";
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(d.getTime())) return "";
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

function getErrorMessage(err, fallback) {
  if (!err.response) return "Tidak dapat terhubung ke server. Coba lagi.";
  const data = err.response.data;

  if (data?.errors) {
    const all = Object.values(data.errors).flat();
    if (all.length) return all.join(" ");
  }
  return data?.message || fallback;
}

function getMonitoringStatus(booking, now) {
  if (booking.status === "completed") {
    return {
      key: "completed",
      label: "Selesai",
      badge: "bg-indigo-50 text-indigo-600 border border-indigo-100",
      topLine: "bg-indigo-500",
    };
  }
  if (booking.status === "rejected") {
    return {
      key: "rejected",
      label: "Ditolak",
      badge: "bg-rose-50 text-rose-600 border border-rose-100",
      topLine: "bg-rose-500",
    };
  }
  if (booking.status === "cancelled") {
    return {
      key: "cancelled",
      label: "Dibatalkan",
      badge: "bg-slate-100 text-slate-600 border border-slate-200",
      topLine: "bg-slate-400",
    };
  }

  // Status 'approved' diklasifikasikan berdasarkan rentang waktu peminjaman
  const start = new Date(booking.start_time);
  const end = new Date(booking.end_time);

  if (now >= start && now <= end) {
    return {
      key: "ongoing",
      label: "Sedang Digunakan",
      badge: "bg-emerald-50 text-emerald-700 border border-emerald-200",
      topLine: "bg-emerald-500",
      isLive: true,
    };
  }
  if (now < start) {
    return {
      key: "scheduled",
      label: "Terjadwal",
      badge: "bg-sky-50 text-sky-700 border border-sky-100",
      topLine: "bg-sky-500",
    };
  }

  return {
    key: "overdue",
    label: "Melewati Jadwal",
    badge: "bg-amber-50 text-amber-700 border border-amber-200",
    topLine: "bg-amber-500",
    canForceComplete: true,
  };
}

export default function Monitoring() {
  const [bookings, setBookings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [now, setNow] = useState(() => new Date());

  // Filter
  const [filterDate, setFilterDate] = useState("");
  const [filterRole, setFilterRole] = useState("Semua");
  const [filterStatus, setFilterStatus] = useState("Semua");

  // Modal Detail & Aksi Darurat Selesai
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [completeTarget, setCompleteTarget] = useState(null);
  const [completeMessage, setCompleteMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [notification, setNotification] = useState({ type: "", text: "" });

  const todayStr = getLocalDateString(now);
  const isTodayActive = filterDate === todayStr;

  const fetchMonitoring = async () => {
    try {
      const res = await api.get("/bookings/monitoring");
      setBookings(res.data);
    } catch (err) {
      setNotification({
        type: "error",
        text: getErrorMessage(err, "Gagal memuat data monitoring reservasi."),
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const loadData = async () => {
      await fetchMonitoring();
    };
    loadData();
  }, []);

  // Perbarui jam acuan tiap 60 detik agar status Sedang Digunakan / Melewati Jadwal akurat
  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!notification.text) return;
    const timer = setTimeout(
      () => setNotification({ type: "", text: "" }),
      4000,
    );
    return () => clearTimeout(timer);
  }, [notification]);

  const openCompleteModal = (booking) => {
    setCompleteTarget(booking);
    setCompleteMessage("");
  };

  const handleCompleteSubmit = async (e) => {
    e.preventDefault();
    if (!completeTarget || isSubmitting) return;

    setIsSubmitting(true);
    try {
      await api.put(`/bookings/${completeTarget.id}/complete`, {
        completion_message: completeMessage,
      });
      setCompleteTarget(null);
      setCompleteMessage("");
      setNotification({
        type: "success",
        text: "Reservasi berhasil ditandai selesai.",
      });
      fetchMonitoring();
    } catch (err) {
      setNotification({
        type: "error",
        text: getErrorMessage(err, "Gagal menyelesaikan reservasi."),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredBookings = bookings.filter((b) => {
    const statusInfo = getMonitoringStatus(b, now);
    const matchDate =
      !filterDate || getLocalDateString(b.start_time) === filterDate;
    const matchRole = filterRole === "Semua" || getRole(b) === filterRole;
    const matchStatus =
      filterStatus === "Semua" || statusInfo.key === filterStatus;

    return matchDate && matchRole && matchStatus;
  });

  const hasActiveFilter =
    Boolean(filterDate) || filterRole !== "Semua" || filterStatus !== "Semua";

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-6xl"
      >
        {/* HEADER & FILTER */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-[#1E293B] mb-2 tracking-tight">
              Monitoring Reservasi
            </h1>
            <p className="text-slate-500">
              Pantau jadwal penggunaan fasilitas yang sedang berjalan,
              terjadwal, hingga selesai.
            </p>
          </div>

          {/* KONTROL FILTER */}
          <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
            {/* Tombol Cepat Hari Ini */}
            <button
              type="button"
              onClick={() => setFilterDate(isTodayActive ? "" : todayStr)}
              className={`px-3.5 py-2.5 rounded-xl text-sm font-bold border transition-colors shadow-sm ${
                isTodayActive
                  ? "bg-orange-500 text-white border-orange-500 shadow-orange-500/20"
                  : "bg-white text-slate-700 border-slate-200 hover:bg-orange-50 hover:text-orange-600 hover:border-orange-200"
              }`}
            >
              Hari Ini
            </button>

            {/* Filter Tanggal Peminjaman */}
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={filterDate}
                onChange={(e) => setFilterDate(e.target.value)}
                aria-label="Filter tanggal peminjaman"
                title="Filter berdasarkan tanggal peminjaman fasilitas"
                className="w-40 sm:w-44 bg-white text-slate-700 font-semibold border border-slate-200 rounded-xl p-2.5 text-sm focus:ring-2 focus:ring-orange-500 outline-none shadow-sm cursor-pointer"
              />
              {filterDate && (
                <button
                  type="button"
                  onClick={() => setFilterDate("")}
                  title="Reset filter tanggal"
                  aria-label="Reset filter tanggal"
                  className="p-2.5 bg-white text-slate-500 hover:text-slate-800 border border-slate-200 hover:bg-slate-50 rounded-xl shadow-sm transition-colors shrink-0"
                >
                  <X size={18} />
                </button>
              )}
            </div>

            {/* Filter Role Peminjam */}
            <div className="relative w-full sm:w-40">
              <select
                value={filterRole}
                onChange={(e) => setFilterRole(e.target.value)}
                aria-label="Filter role peminjam"
                className="w-full bg-white text-slate-700 font-semibold border border-slate-200 rounded-xl p-2.5 pr-9 text-sm focus:ring-2 focus:ring-orange-500 outline-none cursor-pointer shadow-sm appearance-none"
              >
                <option value="Semua">Semua Role</option>
                <option value="Mahasiswa">Mahasiswa</option>
                <option value="Dosen">Dosen</option>
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-slate-400">
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </div>
            </div>

            {/* Filter Status Monitoring */}
            <div className="relative w-full sm:w-48">
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                aria-label="Filter status peminjaman"
                className="w-full bg-white text-slate-700 font-semibold border border-slate-200 rounded-xl p-2.5 pr-9 text-sm focus:ring-2 focus:ring-orange-500 outline-none cursor-pointer shadow-sm appearance-none"
              >
                <option value="Semua">Semua Status</option>
                <option value="ongoing">Sedang Digunakan</option>
                <option value="scheduled">Terjadwal</option>
                <option value="overdue">Melewati Jadwal</option>
                <option value="completed">Selesai</option>
                <option value="rejected">Ditolak</option>
                <option value="cancelled">Dibatalkan</option>
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-slate-400">
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* KARTU TABEL */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full table-fixed min-w-[820px] text-left text-slate-600">
              <thead className="bg-slate-50 text-slate-500 text-sm border-b border-slate-200">
                <tr>
                  <th className="w-[22%] px-6 py-4 font-bold">Peminjam</th>
                  <th className="w-[27%] px-6 py-4 font-bold">
                    Fasilitas & Jadwal
                  </th>
                  <th className="w-[20%] px-6 py-4 font-bold">Keperluan</th>
                  <th className="w-[17%] px-6 py-4 font-bold">Status</th>
                  <th className="w-[14%] px-6 py-4 font-bold text-center">
                    Tindakan
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {isLoading ? (
                  <tr>
                    <td
                      colSpan="5"
                      className="text-center py-10 text-slate-400 animate-pulse font-medium"
                    >
                      Memuat data monitoring...
                    </td>
                  </tr>
                ) : filteredBookings.length === 0 ? (
                  <tr>
                    <td
                      colSpan="5"
                      className="text-center py-12 text-slate-400 font-medium"
                    >
                      <FileText
                        size={40}
                        className="mx-auto text-slate-300 mb-3"
                      />
                      <p>
                        {bookings.length === 0
                          ? "Belum ada data peminjaman yang tercatat."
                          : "Tidak ada data peminjaman yang sesuai dengan filter."}
                      </p>
                      {hasActiveFilter && bookings.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setFilterDate("");
                            setFilterRole("Semua");
                            setFilterStatus("Semua");
                          }}
                          className="mt-3 text-sm font-bold text-orange-500 hover:text-orange-600 underline"
                        >
                          Reset semua filter
                        </button>
                      )}
                    </td>
                  </tr>
                ) : (
                  filteredBookings.map((booking, index) => {
                    const statusInfo = getMonitoringStatus(booking, now);

                    return (
                      <motion.tr
                        key={booking.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.03 }}
                        className="hover:bg-slate-50/80 transition-colors"
                      >
                        {/* PEMINJAM */}
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-bold text-[#1E293B]">
                              {booking.user?.name}
                            </p>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide ${
                                ROLE_BADGE[getRole(booking)] || DEFAULT_BADGE
                              }`}
                            >
                              {getRole(booking)}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 font-medium mt-0.5">
                            {booking.participants} Peserta
                          </p>
                        </td>

                        {/* FASILITAS & JADWAL PEMINJAMAN */}
                        <td className="px-6 py-4">
                          <p className="font-bold text-orange-500 mb-1 truncate">
                            {booking.facility?.name}
                          </p>
                          <div className="text-sm text-slate-500 flex items-center gap-1.5 font-medium">
                            {new Date(booking.start_time).toLocaleDateString(
                              "id-ID",
                            )}
                            <span className="text-slate-300">|</span>
                            {new Date(booking.start_time).toLocaleTimeString(
                              "id-ID",
                              { hour: "2-digit", minute: "2-digit" },
                            )}{" "}
                            -{" "}
                            {new Date(booking.end_time).toLocaleTimeString(
                              "id-ID",
                              { hour: "2-digit", minute: "2-digit" },
                            )}
                          </div>
                        </td>

                        {/* KEPERLUAN */}
                        <td
                          className="px-6 py-4 text-sm truncate font-medium"
                          title={booking.purpose}
                        >
                          {booking.purpose}
                        </td>

                        {/* STATUS */}
                        <td className="px-6 py-4">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${statusInfo.badge}`}
                          >
                            {statusInfo.isLive && (
                              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                            )}
                            {statusInfo.label}
                          </span>
                        </td>

                        {/* AKSI */}
                        <td className="px-6 py-4">
                          <div className="flex items-center justify-center gap-2">
                            <motion.button
                              whileHover={{ scale: 1.08 }}
                              whileTap={{ scale: 0.94 }}
                              type="button"
                              onClick={() => setSelectedBooking(booking)}
                              className="bg-slate-100 text-slate-600 hover:bg-orange-50 hover:text-orange-600 p-2 rounded-xl transition-colors"
                              title="Lihat Detail"
                              aria-label="Lihat Detail"
                            >
                              <EyeDashed size={18} />
                            </motion.button>

                            {statusInfo.canForceComplete && (
                              <motion.button
                                whileHover={{ scale: 1.08 }}
                                whileTap={{ scale: 0.94 }}
                                type="button"
                                onClick={() => openCompleteModal(booking)}
                                className="bg-emerald-50 text-emerald-600 hover:bg-emerald-100 p-2 rounded-xl transition-colors"
                                title="Tandai Selesai (Darurat)"
                                aria-label="Tandai Selesai"
                              >
                                <CheckCircle size={18} />
                              </motion.button>
                            )}
                          </div>
                        </td>
                      </motion.tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </motion.div>

      {/* MODAL DARURAT SELESAI */}
      <AnimatePresence>
        {completeTarget && (
          <div
            onClick={() => !isSubmitting && setCompleteTarget(null)}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white w-full max-w-md rounded-2xl shadow-2xl p-6 relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-full h-1.5 bg-emerald-500"></div>

              <div className="flex justify-between items-start gap-4 mb-2 mt-2">
                <h2 className="text-xl font-extrabold text-[#1E293B]">
                  Selesaikan Reservasi?
                </h2>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setCompleteTarget(null)}
                  className="text-slate-400 hover:text-slate-700 bg-slate-50 hover:bg-slate-100 p-1.5 rounded-lg transition-colors disabled:opacity-50"
                  aria-label="Tutup modal"
                >
                  <X size={20} />
                </button>
              </div>

              <p className="text-sm text-slate-500 leading-relaxed mb-5">
                Rentang Waktu{" "}
                <span className="font-semibold text-[#1E293B]">
                  “{completeTarget.facility?.name}”
                </span>{" "}
                oleh{" "}
                <span className="font-semibold text-[#1E293B]">
                  {completeTarget.user?.name}
                </span>{" "}
                telah berakhir. Tandai reservasi ini sebagai selesai?
              </p>

              <form onSubmit={handleCompleteSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1.5">
                    Catatan Penyelesaian (Opsional)
                  </label>
                  <textarea
                    rows="3"
                    disabled={isSubmitting}
                    value={completeMessage}
                    onChange={(e) => setCompleteMessage(e.target.value)}
                    className="w-full bg-slate-50 text-slate-800 border border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-emerald-500 focus:bg-white outline-none transition-all font-medium"
                    placeholder="Contoh: Ruangan sudah diperiksa kosong dan dikunci petugas..."
                  />
                </div>
                <div className="pt-2 flex justify-end gap-3">
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => setCompleteTarget(null)}
                    className="px-5 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-[#1E293B] font-bold rounded-xl transition-colors text-sm disabled:opacity-50"
                  >
                    Batal
                  </button>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    type="submit"
                    disabled={isSubmitting}
                    className="bg-emerald-500 hover:bg-emerald-600 text-white font-bold px-5 py-2.5 rounded-xl shadow-lg shadow-emerald-500/25 transition-colors text-sm disabled:opacity-50"
                  >
                    {isSubmitting ? "Menyimpan..." : "Tandai Selesai"}
                  </motion.button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL LIHAT DETAIL & AUDIT LOG */}
      <AnimatePresence>
        {selectedBooking &&
          (() => {
            const detailStatus = getMonitoringStatus(selectedBooking, now);
            return (
              <div
                onClick={() => setSelectedBooking(null)}
                className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm"
              >
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 20 }}
                  onClick={(e) => e.stopPropagation()}
                  className="bg-white w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl shadow-2xl p-6 relative"
                >
                  <div
                    className={`absolute top-0 left-0 w-full h-1.5 ${detailStatus.topLine}`}
                  ></div>

                  <div className="flex justify-between items-center mb-5 mt-2">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h2 className="text-xl font-extrabold text-[#1E293B]">
                        Detail Peminjaman
                      </h2>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${detailStatus.badge}`}
                      >
                        {detailStatus.label}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedBooking(null)}
                      className="text-slate-400 hover:text-slate-700 bg-slate-50 hover:bg-slate-100 p-1.5 rounded-lg transition-colors"
                    >
                      <X size={20} />
                    </button>
                  </div>

                  <div className="space-y-4">
                    {/* Fasilitas */}
                    <div>
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                        Fasilitas
                      </p>
                      <p className="font-extrabold text-lg text-[#1E293B]">
                        {selectedBooking.facility?.name}
                      </p>
                    </div>

                    {/* Informasi Peminjam */}
                    <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100 space-y-2">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="text-sm font-bold text-[#1E293B] flex items-center gap-1.5">
                          <User size={15} className="text-slate-400" />
                          {selectedBooking.user?.name}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            ROLE_BADGE[getRole(selectedBooking)] ||
                            DEFAULT_BADGE
                          }`}
                        >
                          {getRole(selectedBooking)}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 font-medium">
                        {selectedBooking.user?.identity_number && (
                          <span className="flex items-center gap-1">
                            <IdCard size={13} />
                            {selectedBooking.user.identity_number}
                          </span>
                        )}
                        {selectedBooking.user?.phone_number && (
                          <span className="flex items-center gap-1">
                            <Phone size={13} />
                            {selectedBooking.user.phone_number}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Jadwal & Peserta */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                          Tanggal Peminjaman
                        </p>
                        <p className="text-sm font-semibold text-slate-800 flex items-center gap-1.5">
                          <Calendar size={14} className="text-slate-400" />
                          {new Date(
                            selectedBooking.start_time,
                          ).toLocaleDateString("id-ID", {
                            weekday: "long",
                            day: "numeric",
                            month: "long",
                            year: "numeric",
                          })}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                          Waktu Peminjaman
                        </p>
                        <p className="text-sm font-semibold text-slate-800 flex items-center gap-1.5">
                          <Clock size={14} className="text-slate-400" />
                          {new Date(
                            selectedBooking.start_time,
                          ).toLocaleTimeString("id-ID", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}{" "}
                          -{" "}
                          {new Date(
                            selectedBooking.end_time,
                          ).toLocaleTimeString("id-ID", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                          Jumlah Peserta
                        </p>
                        <p className="text-sm font-semibold text-slate-800">
                          {selectedBooking.participants} Orang
                        </p>
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                          Tanggal Pengajuan
                        </p>
                        <p className="text-sm font-semibold text-slate-800">
                          {selectedBooking.created_at
                            ? `${new Date(
                                selectedBooking.created_at,
                              ).toLocaleDateString("id-ID", {
                                day: "numeric",
                                month: "long",
                                year: "numeric",
                              })} • ${new Date(
                                selectedBooking.created_at,
                              ).toLocaleTimeString("id-ID", {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}`
                            : "-"}
                        </p>
                      </div>
                    </div>

                    {/* Keperluan */}
                    <div>
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                        Keperluan
                      </p>
                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-slate-800 text-sm font-medium">
                        {selectedBooking.purpose}
                      </div>
                    </div>

                    {/* Log Persetujuan (Approved / Completed) */}
                    {(selectedBooking.status === "approved" ||
                      selectedBooking.status === "completed") &&
                      selectedBooking.logs
                        ?.filter((log) => log.action === "approved")
                        .map((approveLog) => (
                          <div
                            key={approveLog.id || "approved-log"}
                            className="p-4 bg-emerald-50 border border-emerald-100 rounded-xl"
                          >
                            {approveLog.notes && (
                              <div className="mb-3 pb-3 border-b border-emerald-200">
                                <p className="text-sm font-bold text-emerald-600 mb-1 flex items-center gap-1">
                                  <CheckCircle2 size={16} /> Pesan Persetujuan
                                </p>
                                <p className="text-sm text-emerald-700 font-medium">
                                  "{approveLog.notes}"
                                </p>
                              </div>
                            )}

                            <div className="flex flex-col gap-1 text-xs text-emerald-600 font-bold">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span>
                                  Disetujui oleh: {approveLog.user?.name || "-"}
                                </span>
                                <span className="bg-emerald-200/50 px-2 py-0.5 rounded-md text-[10px] uppercase">
                                  {approveLog.user?.roles?.[0]?.name ||
                                    "Petugas"}
                                </span>
                              </div>
                              {approveLog.created_at && (
                                <p className="text-emerald-600/90 font-semibold">
                                  Tanggal disetujui:{" "}
                                  {new Date(
                                    approveLog.created_at,
                                  ).toLocaleDateString("id-ID", {
                                    day: "numeric",
                                    month: "long",
                                    year: "numeric",
                                  })}{" "}
                                  •{" "}
                                  {new Date(
                                    approveLog.created_at,
                                  ).toLocaleTimeString("id-ID", {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })}
                                </p>
                              )}
                            </div>
                          </div>
                        ))}

                    {/* Log Penyelesaian (Completed) */}
                    {selectedBooking.status === "completed" &&
                      selectedBooking.logs
                        ?.filter((log) => log.action === "completed")
                        .map((completeLog) => (
                          <div
                            key={completeLog.id || "completed-log"}
                            className="p-4 bg-indigo-50 border border-indigo-100 rounded-xl"
                          >
                            <div className="mb-3 pb-3 border-b border-indigo-200">
                              <p className="text-sm font-bold text-indigo-600 mb-1 flex items-center gap-1">
                                <CheckCircle size={16} /> Catatan Penyelesaian
                              </p>
                              <p className="text-sm text-indigo-700 font-medium">
                                "{completeLog.notes}"
                              </p>
                            </div>

                            <div className="flex flex-col gap-1 text-xs text-indigo-600 font-bold">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span>
                                  Diselesaikan oleh:{" "}
                                  {completeLog.user?.name || "-"}
                                </span>
                                <span className="bg-indigo-200/50 px-2 py-0.5 rounded-md text-[10px] uppercase">
                                  {completeLog.user?.roles?.[0]?.name || "User"}
                                </span>
                              </div>
                              {completeLog.created_at && (
                                <p className="text-indigo-600/90 font-semibold">
                                  Tanggal selesai:{" "}
                                  {new Date(
                                    completeLog.created_at,
                                  ).toLocaleDateString("id-ID", {
                                    day: "numeric",
                                    month: "long",
                                    year: "numeric",
                                  })}{" "}
                                  •{" "}
                                  {new Date(
                                    completeLog.created_at,
                                  ).toLocaleTimeString("id-ID", {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })}
                                </p>
                              )}
                            </div>
                          </div>
                        ))}

                    {/* Log Penolakan / Pembatalan */}
                    {(selectedBooking.status === "rejected" ||
                      selectedBooking.status === "cancelled") && (
                      <div className="p-4 bg-rose-50 border border-rose-100 rounded-xl">
                        <p className="text-sm font-bold text-rose-600 mb-1 flex items-center gap-1">
                          <AlertCircle size={16} />
                          Alasan{" "}
                          {selectedBooking.status === "rejected"
                            ? "Penolakan"
                            : "Pembatalan"}
                        </p>
                        <p className="text-sm text-rose-700 font-medium">
                          {selectedBooking.rejection_reason ||
                            selectedBooking.logs?.find(
                              (log) => log.action === selectedBooking.status,
                            )?.notes ||
                            "Tidak ada alasan yang dicatat."}
                        </p>

                        {selectedBooking.logs
                          ?.filter(
                            (log) => log.action === selectedBooking.status,
                          )
                          .map((actionLog) => (
                            <div
                              key={
                                actionLog.id || `${selectedBooking.status}-log`
                              }
                              className="mt-3 pt-3 border-t border-rose-200 flex flex-col gap-1 text-xs text-rose-600 font-bold"
                            >
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span>
                                  {selectedBooking.status === "rejected"
                                    ? "Ditolak"
                                    : "Dibatalkan"}{" "}
                                  oleh: {actionLog.user?.name || "-"}
                                </span>
                                <span className="bg-rose-200/50 px-2 py-0.5 rounded-md text-[10px] uppercase">
                                  {actionLog.user?.roles?.[0]?.name || "User"}
                                </span>
                              </div>
                              {actionLog.created_at && (
                                <p className="text-rose-600/90 font-semibold">
                                  Tanggal{" "}
                                  {selectedBooking.status === "rejected"
                                    ? "ditolak"
                                    : "dibatalkan"}
                                  :{" "}
                                  {new Date(
                                    actionLog.created_at,
                                  ).toLocaleDateString("id-ID", {
                                    day: "numeric",
                                    month: "long",
                                    year: "numeric",
                                  })}{" "}
                                  •{" "}
                                  {new Date(
                                    actionLog.created_at,
                                  ).toLocaleTimeString("id-ID", {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })}
                                </p>
                              )}
                            </div>
                          ))}
                      </div>
                    )}
                  </div>

                  <div className="mt-6 flex justify-end">
                    <button
                      type="button"
                      onClick={() => setSelectedBooking(null)}
                      className="bg-slate-800 hover:bg-slate-700 text-white font-bold px-6 py-2.5 rounded-xl transition-colors"
                    >
                      Tutup
                    </button>
                  </div>
                </motion.div>
              </div>
            );
          })()}
      </AnimatePresence>

      {/* NOTIFIKASI FLOATING KANAN BAWAH */}
      <AnimatePresence>
        {notification.text && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            role={notification.type === "error" ? "alert" : "status"}
            aria-live="polite"
            className="fixed bottom-6 right-6 z-50 flex items-center justify-between gap-4 min-w-[300px] sm:min-w-[340px] max-w-md px-4 py-3.5 rounded-xl bg-[#1E293B] text-white shadow-2xl shadow-slate-900/30 border border-slate-700/60"
          >
            <div className="flex items-center gap-3">
              {notification.type === "success" ? (
                <CheckCircle2
                  size={22}
                  strokeWidth={2.2}
                  className="fill-emerald-500 text-[#1E293B] shrink-0"
                />
              ) : (
                <AlertCircle
                  size={22}
                  strokeWidth={2.2}
                  className="fill-rose-500 text-[#1E293B] shrink-0"
                />
              )}
              <span className="text-sm font-medium tracking-wide">
                {notification.text}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setNotification({ type: "", text: "" })}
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
