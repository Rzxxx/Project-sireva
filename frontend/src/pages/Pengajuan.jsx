import { useState, useEffect } from "react";
import api from "../lib/axios";
import { motion, AnimatePresence } from "framer-motion";
import { Check, X, AlertCircle, FileText, CheckCircle2 } from "lucide-react";

const getRole = (b) => b.user?.roles?.[0]?.name ?? "Tanpa Role";

const ROLE_BADGE = {
  Mahasiswa: "bg-sky-50 text-sky-700 border border-sky-100",
  Dosen: "bg-emerald-50 text-emerald-700 border border-emerald-100",
};
const DEFAULT_BADGE = "bg-slate-100 text-slate-600 border border-slate-200";

const getLocalDateString = (dateStr) => {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "";
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export default function Pengajuan() {
  const [bookings, setBookings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filterRole, setFilterRole] = useState("Semua");
  const [filterDate, setFilterDate] = useState("");

  // Modal Reject
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [selectedBookingId, setSelectedBookingId] = useState(null);
  const [rejectReason, setRejectReason] = useState("");
  const [error, setError] = useState("");

  // Modal Approve
  const [isApproveModalOpen, setIsApproveModalOpen] = useState(false);
  const [approveBookingId, setApproveBookingId] = useState(null);
  const [approvalMessage, setApprovalMessage] = useState("");

  const [notification, setNotification] = useState({ type: "", text: "" });
  useEffect(() => {
    if (!notification.text) return;
    const timer = setTimeout(
      () => setNotification({ type: "", text: "" }),
      4000,
    );
    return () => clearTimeout(timer);
  }, [notification]);

  const fetchPending = async () => {
    try {
      const response = await api.get("/bookings/pending");
      setBookings(response.data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const loadData = async () => {
      await fetchPending();
    };
    loadData();
  }, []);

  // Fungsi Approve
  const openApproveModal = (id) => {
    setApproveBookingId(id);
    setApprovalMessage("");
    setIsApproveModalOpen(true);
  };

  const handleApproveSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/bookings/${approveBookingId}/process`, {
        action: "approve",
        approval_message: approvalMessage,
      });
      setIsApproveModalOpen(false);
      setNotification({
        type: "success",
        text: "Pengajuan berhasil disetujui!",
      });
      fetchPending();
    } catch (err) {
      setNotification({
        type: "error",
        text: err.response?.data?.message || "Gagal menyetujui peminjaman",
      });
    }
  };

  // Fungsi Buka Modal Reject
  const openRejectModal = (id) => {
    setSelectedBookingId(id);
    setRejectReason("");
    setError("");
    setIsRejectModalOpen(true);
  };

  // Fungsi Submit Reject
  const handleReject = async (e) => {
    e.preventDefault();
    if (!rejectReason.trim()) {
      setError("Alasan penolakan wajib diisi!");
      return;
    }
    try {
      await api.put(`/bookings/${selectedBookingId}/process`, {
        action: "reject",
        rejection_reason: rejectReason,
      });
      setIsRejectModalOpen(false);
      setNotification({
        type: "success",
        text: "Pengajuan berhasil ditolak!",
      });
      fetchPending();
    } catch (err) {
      setError(err.response?.data?.message || "Gagal menolak peminjaman");
    }
  };

  const filteredBookings = bookings.filter((b) => {
    const matchRole = filterRole === "Semua" || getRole(b) === filterRole;
    const matchDate =
      !filterDate || getLocalDateString(b.created_at) === filterDate;
    return matchRole && matchDate;
  });

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-6xl"
      >
        {/* HEADER HALAMAN */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-[#1E293B] mb-2 tracking-tight">
              Pengajuan Reservasi
            </h1>
            <p className="text-slate-500">
              Daftar pengajuan peminjaman yang menunggu persetujuan Anda.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
            {/* FILTER TANGGAL */}
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <input
                type="date"
                value={filterDate}
                onChange={(e) => setFilterDate(e.target.value)}
                aria-label="Filter tanggal peminjaman"
                className="w-full sm:w-44 bg-white text-slate-700 font-semibold border border-slate-200 rounded-xl p-2.5 focus:ring-2 focus:ring-orange-500 outline-none shadow-sm cursor-pointer"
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

            {/* FILTER ROLE PEMINJAM */}
            <div className="relative w-full sm:w-48">
              <select
                value={filterRole}
                onChange={(e) => setFilterRole(e.target.value)}
                aria-label="Filter role peminjam"
                className="w-full bg-white text-slate-700 font-semibold border border-slate-200 rounded-xl p-2.5 focus:ring-2 focus:ring-orange-500 outline-none cursor-pointer shadow-sm appearance-none"
              >
                <option value="Semua">Semua</option>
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
                  ></path>
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* KARTU TABEL */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-slate-600">
              <thead className="bg-slate-50 text-slate-500 text-sm border-b border-slate-200">
                <tr>
                  <th className="px-6 py-4 font-bold">Peminjam</th>
                  <th className="px-6 py-4 font-bold">Tgl. Pengajuan</th>
                  <th className="px-6 py-4 font-bold">Fasilitas & Waktu</th>
                  <th className="px-6 py-4 font-bold">Keperluan</th>
                  <th className="px-6 py-4 font-bold text-center">Tindakan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {isLoading ? (
                  <tr>
                    <td
                      colSpan="5"
                      className="text-center py-10 text-slate-400 animate-pulse font-medium"
                    >
                      Memuat data...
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
                          ? "Tidak ada pengajuan yang menunggu persetujuan."
                          : "Tidak ada pengajuan yang sesuai dengan filter."}
                      </p>
                      {bookings.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setFilterRole("Semua");
                            setFilterDate("");
                          }}
                          className="mt-3 text-sm font-bold text-orange-500 hover:text-orange-600 underline"
                        >
                          Reset semua filter
                        </button>
                      )}
                    </td>
                  </tr>
                ) : (
                  filteredBookings.map((booking, index) => (
                    <motion.tr
                      key={booking.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                      className="hover:bg-slate-50/80 transition-colors group"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-bold text-[#1E293B]">
                            {booking.user.name}
                          </p>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide ${
                              ROLE_BADGE[getRole(booking)] || DEFAULT_BADGE
                            }`}
                          >
                            {getRole(booking)}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 font-medium">
                          {booking.participants} Peserta
                        </p>
                      </td>

                      <td className="px-6 py-4 text-sm font-medium">
                        {booking.created_at ? (
                          <>
                            <p className="text-[#1E293B] font-semibold">
                              {new Date(booking.created_at).toLocaleDateString(
                                "id-ID",
                                {
                                  day: "2-digit",
                                  month: "2-digit",
                                  year: "numeric",
                                },
                              )}
                            </p>
                            <p className="text-xs text-slate-400">
                              Pukul{" "}
                              {new Date(booking.created_at).toLocaleTimeString(
                                "id-ID",
                                {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                },
                              )}
                            </p>
                          </>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </td>

                      <td className="px-6 py-4">
                        <p className="font-bold text-orange-500 mb-1 truncate">
                          {booking.facility?.name}
                        </p>
                        {booking.facility && !booking.facility.is_active && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 mb-1 rounded-md text-[11px] font-bold bg-rose-50 text-rose-600 border border-rose-200">
                            Fasilitas Nonaktif - Segera Konfirmasi Penolakan
                          </span>
                        )}
                        <div className="text-sm text-slate-500 flex items-center gap-1.5 font-medium">
                          {new Date(booking.start_time).toLocaleDateString(
                            "id-ID",
                          )}
                          <span className="text-slate-300">|</span>
                          {new Date(booking.start_time).toLocaleTimeString(
                            "id-ID",
                            { hour: "2-digit", minute: "2-digit" },
                          )}{" "}
                          -
                          {new Date(booking.end_time).toLocaleTimeString(
                            "id-ID",
                            { hour: "2-digit", minute: "2-digit" },
                          )}
                        </div>
                      </td>

                      <td
                        className="px-6 py-4 text-sm max-w-[200px] truncate font-medium"
                        title={booking.purpose}
                      >
                        {booking.purpose}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-center gap-2">
                          <motion.button
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.9 }}
                            onClick={() => openApproveModal(booking.id)}
                            className="bg-emerald-50 text-emerald-600 hover:bg-emerald-100 p-2.5 rounded-xl transition-colors"
                            title="Setujui"
                          >
                            <Check size={18} strokeWidth={3} />
                          </motion.button>
                          <motion.button
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.9 }}
                            onClick={() => openRejectModal(booking.id)}
                            className="bg-rose-50 text-rose-600 hover:bg-rose-100 p-2.5 rounded-xl transition-colors"
                            title="Tolak"
                          >
                            <X size={18} strokeWidth={3} />
                          </motion.button>
                        </div>
                      </td>
                    </motion.tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* MODAL REJECT - Tema Terang */}
        <AnimatePresence>
          {isRejectModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                className="bg-white w-full max-w-md rounded-2xl shadow-2xl p-6 relative overflow-hidden"
              >
                {/* Aksen Garis Atas Rose */}
                <div className="absolute top-0 left-0 w-full h-1.5 bg-rose-500"></div>

                <div className="flex justify-between items-center mb-6 mt-2">
                  <h2 className="text-xl font-extrabold text-[#1E293B]">
                    Tolak Peminjaman
                  </h2>
                  <button
                    onClick={() => setIsRejectModalOpen(false)}
                    className="text-slate-400 hover:text-slate-700 bg-slate-50 hover:bg-slate-100 p-1.5 rounded-lg transition-colors"
                  >
                    <X size={20} />
                  </button>
                </div>

                {error && (
                  <motion.div
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="bg-rose-50 text-rose-500 p-3 rounded-lg mb-5 text-sm flex gap-2 items-center border border-rose-100 font-medium"
                  >
                    <AlertCircle size={16} /> {error}
                  </motion.div>
                )}

                <form onSubmit={handleReject} className="space-y-4">
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-1.5">
                      Alasan Penolakan (Wajib)
                    </label>
                    <textarea
                      required
                      rows="3"
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                      className="w-full bg-slate-50 text-slate-800 border border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-rose-500 focus:bg-white outline-none transition-all font-medium"
                      placeholder="Ketik alasan penolakan disini..."
                    />
                  </div>
                  <div className="pt-4 flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => setIsRejectModalOpen(false)}
                      className="px-5 py-2.5 text-slate-500 font-bold hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors"
                    >
                      Batal
                    </button>
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      type="submit"
                      className="bg-rose-500 hover:bg-rose-600 text-white font-bold px-6 py-2.5 rounded-xl shadow-lg shadow-rose-500/30 transition-colors"
                    >
                      Tolak Pengajuan
                    </motion.button>
                  </div>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* MODAL APPROVE - Tema Hijau */}
        <AnimatePresence>
          {isApproveModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                className="bg-white w-full max-w-md rounded-2xl shadow-2xl p-6 relative overflow-hidden"
              >
                {/* Aksen Garis Atas Hijau */}
                <div className="absolute top-0 left-0 w-full h-1.5 bg-emerald-500"></div>

                <div className="flex justify-between items-center mb-6 mt-2">
                  <h2 className="text-xl font-extrabold text-[#1E293B]">
                    Setujui Peminjaman
                  </h2>
                  <button
                    onClick={() => setIsApproveModalOpen(false)}
                    className="text-slate-400 hover:text-slate-700 bg-slate-50 hover:bg-slate-100 p-1.5 rounded-lg transition-colors"
                  >
                    <X size={20} />
                  </button>
                </div>

                <form onSubmit={handleApproveSubmit} className="space-y-4">
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-1.5">
                      Tambahkan Pesan (Opsional)
                    </label>
                    <textarea
                      rows="3"
                      value={approvalMessage}
                      onChange={(e) => setApprovalMessage(e.target.value)}
                      className="w-full bg-slate-50 text-slate-800 border border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-emerald-500 focus:bg-white outline-none transition-all font-medium"
                      placeholder="Ketik pesan disini..."
                    />
                  </div>
                  <div className="pt-4 flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => setIsApproveModalOpen(false)}
                      className="px-5 py-2.5 text-slate-500 font-bold hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors"
                    >
                      Batal
                    </button>
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      type="submit"
                      className="bg-emerald-500 hover:bg-emerald-600 text-white font-bold px-6 py-2.5 rounded-xl shadow-lg shadow-emerald-500/30 transition-colors"
                    >
                      Setujui Pengajuan
                    </motion.button>
                  </div>
                </form>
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
            role="status"
            aria-live="polite"
            className="fixed bottom-6 right-6 z-50 flex items-center justify-between gap-4 min-w-[300px] sm:min-w-[340px] max-w-md px-4 py-3.5 rounded-xl bg-[#1E293B] text-white shadow-2xl shadow-slate-900/30 border border-slate-700/60"
          >
            <div className="flex items-center gap-3">
              {notification.type === "success" ? (
                <CheckCircle2
                  size={24}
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
