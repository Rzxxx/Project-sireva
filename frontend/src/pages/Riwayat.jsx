import { useState, useEffect } from "react";
import api from "../lib/axios";
import { motion, AnimatePresence } from "framer-motion";
import {
  Calendar,
  Clock,
  AlertCircle,
  X,
  Info,
  CheckCircle,
  CheckCircle2,
} from "lucide-react";

const getLocalDateString = (dateStr) => {
  if (!dateStr) return "";
  const d = new Date(dateStr);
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

export default function Riwayat() {
  const [myBookings, setMyBookings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState("Semua");
  const [filterDate, setFilterDate] = useState("");
  const [sortOrder, setSortOrder] = useState("desc");
  const [now, setNow] = useState(() => new Date());
  const [selectedBooking, setSelectedBooking] = useState(null);

  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState("");

  const [completeTarget, setCompleteTarget] = useState(null);
  const [completeMessage, setCompleteMessage] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [notification, setNotification] = useState({ type: "", text: "" });
  const [errorText, setErrorText] = useState("");

  useEffect(() => {
    if (!notification.text) return;
    const timer = setTimeout(
      () => setNotification({ type: "", text: "" }),
      4000,
    );
    return () => clearTimeout(timer);
  }, [notification]);

  const fetchData = async () => {
    try {
      setIsLoading(true);
      setErrorText("");

      const bookRes = await api.get("/my-bookings");
      setMyBookings(bookRes.data);
    } catch (err) {
      console.error(err);
      setErrorText(
        err.response?.data?.message || "Gagal memuat data riwayat booking.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!errorText) return;
    const timer = setTimeout(() => setErrorText(""), 4000);
    return () => clearTimeout(timer);
  }, [errorText]);

  useEffect(() => {
    const loadData = async () => {
      await fetchData();
    };
    loadData();
  }, []);

  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(interval);
  }, []);

  const openCancelModal = (booking) => {
    setCancelTarget(booking);
    setCancelReason("");
  };

  const handleCancelSubmit = async (e) => {
    e.preventDefault();
    if (!cancelTarget || isSubmitting) return;
    if (!cancelReason.trim()) {
      setNotification({
        type: "error",
        text: "Alasan pembatalan wajib diisi.",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      await api.put(`/bookings/${cancelTarget.id}/cancel`, {
        reason: cancelReason,
      });
      setCancelTarget(null);
      setCancelReason("");
      setNotification({
        type: "success",
        text: "Reservasi berhasil dibatalkan.",
      });
      fetchData();
    } catch (err) {
      setNotification({
        type: "error",
        text: getErrorMessage(err, "Gagal membatalkan reservasi."),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const openCompleteModal = (booking) => {
    if (new Date() < new Date(booking.start_time)) {
      const tgl = new Date(booking.start_time).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
      const jam = new Date(booking.start_time).toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
      });
      setNotification({
        type: "error",
        text: `Peminjaman baru dapat diselesaikan setelah jadwal dimulai (${tgl} pukul ${jam}).`,
      });
      return;
    }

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
      fetchData();
    } catch (err) {
      setNotification({
        type: "error",
        text: getErrorMessage(err, "Gagal menyelesaikan reservasi."),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredBookings = myBookings
    .filter((b) => {
      const matchStatus = filterStatus === "Semua" || b.status === filterStatus;
      const matchDate =
        !filterDate || getLocalDateString(b.created_at) === filterDate;
      return matchStatus && matchDate;
    })
    .sort((a, b) => {
      const timeA = new Date(a.created_at || 0).getTime();
      const timeB = new Date(b.created_at || 0).getTime();
      return sortOrder === "desc" ? timeB - timeA : timeA - timeB;
    });

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-4xl"
      >
        <div className="mb-6">
          <h1 className="text-3xl font-extrabold text-[#1E293B] mb-2 tracking-tight">
            Riwayat Reservasi
          </h1>
          <p className="text-slate-500">
            Daftar riwayat reservasi fasilitas kampus Anda.
          </p>
        </div>

        {/* FILTER & URUTAN */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
            {/* FILTER TANGGAL PENGAJUAN */}
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <input
                type="date"
                value={filterDate}
                onChange={(e) => setFilterDate(e.target.value)}
                aria-label="Filter tanggal pengajuan"
                title="Filter berdasarkan tanggal pengajuan"
                className="w-full sm:w-44 bg-white text-slate-700 font-semibold border border-slate-200 rounded-xl p-2.5 focus:ring-2 focus:ring-orange-500 outline-none shadow-sm cursor-pointer text-sm"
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

            {/* FILTER STATUS */}
            <div className="relative w-full sm:w-48">
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                aria-label="Filter status pengajuan"
                className="w-full bg-white text-slate-700 font-semibold border border-slate-200 rounded-xl p-2.5 pr-9 focus:ring-2 focus:ring-orange-500 outline-none cursor-pointer shadow-sm appearance-none text-sm"
              >
                <option value="Semua">Semua Status</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="completed">Completed</option>
                <option value="rejected">Rejected</option>
                <option value="cancelled">Cancelled</option>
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

          {/* URUTKAN TANGGAL PENGAJUAN */}
          <div className="relative w-full sm:w-48">
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              aria-label="Urutkan berdasarkan tanggal pengajuan"
              className="w-full bg-white text-slate-700 font-semibold border border-slate-200 rounded-xl p-2.5 pr-9 focus:ring-2 focus:ring-orange-500 outline-none cursor-pointer shadow-sm appearance-none text-sm"
            >
              <option value="desc">Pengajuan Terbaru</option>
              <option value="asc">Pengajuan Terlama</option>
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

        <div className="space-y-4">
          {isLoading ? (
            [1, 2, 3].map((n) => (
              <div
                key={n}
                role="status"
                aria-label="Memuat riwayat reservasi"
                className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 animate-pulse"
              >
                <div className="space-y-2.5 w-full sm:w-2/3">
                  <div className="h-5 w-48 bg-slate-200 rounded-lg" />
                  <div className="h-4 w-64 bg-slate-100 rounded-md" />
                  <div className="h-3.5 w-44 bg-slate-100 rounded-md" />
                </div>
                <div className="flex flex-col items-start sm:items-end gap-2.5 w-full sm:w-auto">
                  <div className="h-5 w-20 bg-slate-200 rounded-full" />
                  <div className="h-4 w-36 bg-slate-100 rounded-md" />
                </div>
              </div>
            ))
          ) : filteredBookings.length === 0 ? (
            <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm text-center">
              <Calendar size={40} className="mx-auto text-slate-300 mb-3" />
              <p className="text-slate-500 font-medium">
                {myBookings.length === 0
                  ? "Belum ada riwayat reservasi."
                  : "Tidak ada riwayat reservasi yang sesuai dengan filter."}
              </p>
              {myBookings.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setFilterStatus("Semua");
                    setFilterDate("");
                  }}
                  className="mt-3 text-sm font-bold text-orange-500 hover:text-orange-600 underline"
                >
                  Reset semua filter
                </button>
              )}
            </div>
          ) : (
            filteredBookings.map((booking, index) => (
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
                key={booking.id}
                className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 hover:shadow-md transition-shadow group"
              >
                <div>
                  <h3 className="font-bold text-lg text-[#1E293B]">
                    {booking.facility.name}
                  </h3>
                  <p className="text-sm text-slate-500 flex items-center gap-1.5 mt-1 font-medium">
                    <Calendar size={14} className="text-slate-400" />
                    {new Date(booking.start_time).toLocaleDateString("id-ID")}
                    <span className="text-slate-300 mx-1">|</span>
                    <Clock size={14} className="text-slate-400" />
                    {new Date(booking.start_time).toLocaleTimeString("id-ID", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                    <span className="mx-0.5">-</span>
                    {new Date(booking.end_time).toLocaleTimeString("id-ID", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                  {booking.created_at && (
                    <p className="text-xs text-slate-400 mt-1.5 font-medium">
                      Diajukan pada{" "}
                      {new Date(booking.created_at).toLocaleDateString(
                        "id-ID",
                        {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        },
                      )}{" "}
                      pukul{" "}
                      {new Date(booking.created_at).toLocaleTimeString(
                        "id-ID",
                        {
                          hour: "2-digit",
                          minute: "2-digit",
                        },
                      )}
                    </p>
                  )}
                </div>

                <div className="flex flex-col items-start sm:items-end w-full sm:w-auto gap-2">
                  <span
                    className={`px-3 py-1 rounded-full text-[10px] tracking-wider font-extrabold uppercase
                  ${
                    booking.status === "approved"
                      ? "bg-emerald-50 text-emerald-600 border border-emerald-100"
                      : booking.status === "pending"
                        ? "bg-sky-50 text-sky-600 border border-sky-100"
                        : booking.status === "completed"
                          ? "bg-indigo-50 text-indigo-600 border border-indigo-100"
                          : booking.status === "cancelled"
                            ? "bg-slate-100 text-slate-500 border border-slate-200"
                            : "bg-rose-50 text-rose-600 border border-rose-100"
                  }`}
                  >
                    {booking.status}
                  </span>

                  <div className="flex items-center gap-4 mt-1">
                    {/* Tombol Konfirmasi Selesai jika status Approved) */}
                    {booking.status === "approved" &&
                      (() => {
                        const hasStarted = now >= new Date(booking.start_time);
                        return (
                          <button
                            type="button"
                            onClick={() => openCompleteModal(booking)}
                            title={
                              hasStarted
                                ? "Tandai peminjaman selesai"
                                : "Tersedia setelah jadwal peminjaman dimulai"
                            }
                            className={`text-xs font-bold flex items-center gap-1 transition-colors ${
                              hasStarted
                                ? "text-emerald-600 hover:text-emerald-700"
                                : "text-slate-400 hover:text-slate-500 cursor-not-allowed"
                            }`}
                          >
                            <CheckCircle size={14} /> Selesai
                          </button>
                        );
                      })()}

                    <button
                      type="button"
                      onClick={() => setSelectedBooking(booking)}
                      className="text-xs text-slate-600 hover:text-orange-500 font-bold flex items-center gap-1 transition-colors"
                    >
                      <Info size={14} /> Lihat Detail
                    </button>

                    {(booking.status === "pending" ||
                      booking.status === "approved") && (
                      <button
                        onClick={() => openCancelModal(booking)}
                        className="text-xs text-rose-500 hover:text-rose-700 font-bold transition-colors"
                      >
                        Batalkan
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            ))
          )}
        </div>

        {/* MODAL CANCEL */}
        <AnimatePresence>
          {cancelTarget && (
            <div
              onClick={() => !isSubmitting && setCancelTarget(null)}
              className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                onClick={(e) => e.stopPropagation()}
                className="bg-white w-full max-w-md rounded-2xl shadow-2xl p-6 relative overflow-hidden"
              >
                <div className="absolute top-0 left-0 w-full h-1.5 bg-rose-500"></div>

                <div className="flex justify-between items-start gap-4 mb-2 mt-2">
                  <h2 className="text-xl font-extrabold text-[#1E293B]">
                    Batalkan Reservasi?
                  </h2>
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => setCancelTarget(null)}
                    className="text-slate-400 hover:text-slate-700 bg-slate-50 hover:bg-slate-100 p-1.5 rounded-lg transition-colors disabled:opacity-50"
                    aria-label="Tutup modal"
                  >
                    <X size={20} />
                  </button>
                </div>

                <p className="text-sm text-slate-500 leading-relaxed mb-5">
                  Anda akan membatalkan pengajuan reservasi{" "}
                  <span className="font-semibold text-[#1E293B]">
                    “{cancelTarget.facility?.name}”
                  </span>
                  . Tindakan ini tidak dapat dibatalkan.
                </p>

                <form onSubmit={handleCancelSubmit} className="space-y-4">
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-1.5">
                      Alasan Pembatalan (Wajib)
                    </label>
                    <textarea
                      required
                      rows="3"
                      disabled={isSubmitting}
                      value={cancelReason}
                      onChange={(e) => setCancelReason(e.target.value)}
                      className="w-full bg-slate-50 text-slate-800 border border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-rose-500 focus:bg-white outline-none transition-all font-medium"
                      placeholder="Tulis alasan pembatalan di sini..."
                    />
                  </div>
                  <div className="pt-2 flex justify-end gap-3">
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => setCancelTarget(null)}
                      className="px-5 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-[#1E293B] font-bold rounded-xl transition-colors text-sm disabled:opacity-50"
                    >
                      Kembali
                    </button>
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      type="submit"
                      disabled={isSubmitting}
                      className="bg-rose-600 hover:bg-rose-500 text-white font-bold px-5 py-2.5 rounded-xl shadow-lg shadow-rose-500/25 transition-colors text-sm disabled:opacity-50"
                    >
                      {isSubmitting ? "Membatalkan..." : "Batalkan Reservasi"}
                    </motion.button>
                  </div>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* MODAL COMPLETE */}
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
                  Konfirmasi bahwa penggunaan{" "}
                  <span className="font-semibold text-[#1E293B]">
                    “{completeTarget.facility?.name}”
                  </span>{" "}
                  telah selesai dilakukan.
                </p>

                <form onSubmit={handleCompleteSubmit} className="space-y-4">
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-1.5">
                      Pesan Tambahan (Opsional)
                    </label>
                    <textarea
                      rows="3"
                      disabled={isSubmitting}
                      value={completeMessage}
                      onChange={(e) => setCompleteMessage(e.target.value)}
                      className="w-full bg-slate-50 text-slate-800 border border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-emerald-500 focus:bg-white outline-none transition-all font-medium"
                      placeholder="Contoh: Kunci ruangan sudah dikembalikan ke bagian Administrasi..."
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

        {/* MODAL LIHAT DETAIL */}
        <AnimatePresence>
          {selectedBooking && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                className="bg-white w-full max-w-lg rounded-2xl shadow-2xl p-6 relative overflow-hidden max-h-[90vh] overflow-y-auto"
              >
                {/* Aksen Garis Atas Berdasarkan Status */}
                <div
                  className={`absolute top-0 left-0 w-full h-1.5 ${
                    selectedBooking.status === "approved"
                      ? "bg-emerald-500"
                      : selectedBooking.status === "completed"
                        ? "bg-indigo-500"
                        : selectedBooking.status === "rejected"
                          ? "bg-rose-500"
                          : selectedBooking.status === "cancelled"
                            ? "bg-slate-400"
                            : "bg-sky-500"
                  }`}
                ></div>

                <div className="flex justify-between items-center mb-6 mt-2">
                  <h2 className="text-xl font-extrabold text-[#1E293B]">
                    Detail Reservasi
                  </h2>
                  <button
                    onClick={() => setSelectedBooking(null)}
                    className="text-slate-400 hover:text-slate-700 bg-slate-50 hover:bg-slate-100 p-1.5 rounded-lg transition-colors"
                  >
                    <X size={20} />
                  </button>
                </div>

                <div className="space-y-4">
                  <div>
                    <p className="text-sm font-bold text-slate-500 mb-1">
                      Fasilitas
                    </p>
                    <p className="font-extrabold text-lg text-[#1E293B]">
                      {selectedBooking.facility.name}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm font-bold text-slate-500 mb-1">
                        Tanggal Peminjaman
                      </p>
                      <p className="font-medium text-slate-800">
                        {new Date(
                          selectedBooking.start_time,
                        ).toLocaleDateString("id-ID", {
                          weekday: "long",
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                        })}
                      </p>
                    </div>

                    <div>
                      <p className="text-sm font-bold text-slate-500 mb-1">
                        Rentang Waktu
                      </p>
                      <p className="font-medium text-slate-800">
                        {new Date(
                          selectedBooking.start_time,
                        ).toLocaleTimeString("id-ID", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}{" "}
                        -
                        {new Date(selectedBooking.end_time).toLocaleTimeString(
                          "id-ID",
                          { hour: "2-digit", minute: "2-digit" },
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm font-bold text-slate-500 mb-1">
                        Jumlah Peserta
                      </p>
                      <p className="font-medium text-slate-800">
                        {selectedBooking.participants} Orang
                      </p>
                    </div>

                    <div>
                      <p className="text-sm font-bold text-slate-500 mb-1">
                        Tanggal Pengajuan
                      </p>
                      <p className="font-medium text-slate-800">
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

                  <div>
                    <p className="text-sm font-bold text-slate-500 mb-1">
                      Keperluan
                    </p>
                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-slate-800 text-sm">
                      {selectedBooking.purpose}
                    </div>
                  </div>

                  {/* Tampilkan Pesan & Info Persetujuan jika Disetujui atau Selesai */}
                  {(selectedBooking.status === "approved" ||
                    selectedBooking.status === "completed") &&
                    selectedBooking.logs
                      ?.filter((log) => log.action === "approved")
                      .map((approveLog) => (
                        <motion.div
                          key={approveLog.id || "approved-log"}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="mt-4 p-4 bg-emerald-50 border border-emerald-100 rounded-xl"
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
                                {approveLog.user?.roles?.[0]?.name || "Petugas"}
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
                        </motion.div>
                      ))}

                  {/* Tampilkan Catatan & Waktu Selesai jika Selesai */}
                  {selectedBooking.status === "completed" &&
                    selectedBooking.logs
                      ?.filter((log) => log.action === "completed")
                      .map((completeLog) => (
                        <motion.div
                          key={completeLog.id || "completed-log"}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="mt-3 p-4 bg-indigo-50 border border-indigo-100 rounded-xl"
                        >
                          <div className="mb-3 pb-3 border-b border-indigo-200">
                            <p className="text-sm font-bold text-indigo-600 mb-1 flex items-center gap-1">
                              <CheckCircle size={16} /> Catatan Pengembalian
                            </p>
                            <p className="text-sm text-indigo-700 font-medium">
                              "
                              {completeLog.notes ||
                                "Peminjaman diselesaikan oleh pengguna."}
                              "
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
                        </motion.div>
                      ))}

                  {/* Tampilkan Alasan jika Ditolak atau Dibatalkan */}
                  {(selectedBooking.status === "rejected" ||
                    selectedBooking.status === "cancelled") && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mt-4 p-4 bg-rose-50 border border-rose-100 rounded-xl"
                    >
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

                      {/* MENAMPILKAN PEMROSES & TANGGAL DARI AUDIT LOG */}
                      {selectedBooking.logs
                        ?.filter((log) => log.action === selectedBooking.status)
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
                    </motion.div>
                  )}
                </div>

                <div className="mt-8 flex justify-end">
                  <button
                    onClick={() => setSelectedBooking(null)}
                    className="bg-slate-800 hover:bg-slate-700 text-white font-bold px-6 py-2.5 rounded-xl transition-colors"
                  >
                    Tutup
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </motion.div>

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
