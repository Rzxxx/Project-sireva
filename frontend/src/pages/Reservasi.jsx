import { useState, useEffect } from "react";
import api from "../lib/axios";
import { motion, AnimatePresence } from "framer-motion";
import {
  CalendarDays,
  Clock,
  AlertCircle,
  CheckCircle2,
  Users,
  FileText,
  X,
} from "lucide-react";

function getErrorMessage(err, fallback) {
  if (!err.response) return "Tidak dapat terhubung ke server. Coba lagi.";
  const data = err.response.data;

  if (data?.errors) {
    const all = Object.values(data.errors).flat();
    if (all.length) return all.join(" ");
  }
  return data?.message || fallback;
}

export default function Reservasi() {
  const [facilities, setFacilities] = useState([]);
  const [formData, setFormData] = useState({
    facility_id: "",
    date: "",
    start_time: "",
    end_time: "",
    participants: "",
    purpose: "",
  });
  const [message, setMessage] = useState({ type: "", text: "" });
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (message.text) {
      const timer = setTimeout(() => setMessage({ type: "", text: "" }), 4000);
      return () => clearTimeout(timer);
    }
  }, [message]);

  useEffect(() => {
    const fetchFacilities = async () => {
      try {
        const res = await api.get("/facilities");
        setFacilities(res.data);
      } catch (err) {
        console.error(err);
      }
    };
    fetchFacilities();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage({ type: "", text: "" });

    if (formData.end_time <= formData.start_time) {
      setIsLoading(false);
      setMessage({
        type: "error",
        text: "Jam selesai harus lebih akhir dari jam mulai.",
      });
      return;
    }

    setIsLoading(true);

    if (parseInt(formData.participants, 10) < 10) {
      setIsLoading(false);
      setMessage({
        type: "error",
        text: "Jumlah peserta minimal 10 orang.",
      });
      return;
    }

    setIsLoading(true);

    const payload = {
      facility_id: formData.facility_id,
      start_time: `${formData.date} ${formData.start_time}:00`,
      end_time: `${formData.date} ${formData.end_time}:00`,
      participants: parseInt(formData.participants, 10),
      purpose: formData.purpose,
    };

    try {
      await api.post("/bookings", payload);
      setMessage({
        type: "success",
        text: "Reservasi berhasil diajukan! Silakan cek menu Riwayat untuk detail.",
      });
      setFormData({
        facility_id: "",
        date: "",
        start_time: "",
        end_time: "",
        participants: "",
        purpose: "",
      });
    } catch (error) {
      setMessage({
        type: "error",
        text: getErrorMessage(error, "Gagal mengajukan reservasi"),
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-3xl"
      >
        <div className="mb-6">
          <h1 className="text-3xl font-extrabold text-[#1E293B] mb-2 tracking-tight">
            Formulir Reservasi
          </h1>
          <p className="text-slate-500">
            Ajukan peminjaman ruangan atau fasilitas kampus.
          </p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1.5">
                Pilih Fasilitas
              </label>
              <select
                required
                value={formData.facility_id}
                onChange={(e) =>
                  setFormData({ ...formData, facility_id: e.target.value })
                }
                className="w-full bg-slate-50 text-slate-800 border border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-orange-500 focus:bg-white outline-none transition-all cursor-pointer font-medium"
              >
                <option value="">-- Pilih Ruangan --</option>
                {facilities
                  .filter((f) => f.is_active)
                  .map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name} ({f.type})
                    </option>
                  ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1.5">
                  Tanggal
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <CalendarDays size={18} className="text-slate-400" />
                  </div>
                  <input
                    type="date"
                    required
                    value={formData.date}
                    onChange={(e) =>
                      setFormData({ ...formData, date: e.target.value })
                    }
                    className="w-full bg-slate-50 text-slate-800 border border-slate-200 rounded-xl p-3 pl-10 focus:ring-2 focus:ring-orange-500 focus:bg-white outline-none transition-all font-medium"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1.5">
                  Jumlah Peserta
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Users size={18} className="text-slate-400" />
                  </div>
                  <input
                    type="number"
                    min="5"
                    required
                    value={formData.participants}
                    onChange={(e) =>
                      setFormData({ ...formData, participants: e.target.value })
                    }
                    className="w-full bg-slate-50 text-slate-800 border border-slate-200 rounded-xl p-3 pl-10 focus:ring-2 focus:ring-orange-500 focus:bg-white outline-none transition-all font-medium"
                    placeholder="Cth: 20"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1.5">
                  Jam Mulai
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Clock size={18} className="text-slate-400" />
                  </div>
                  <input
                    type="time"
                    required
                    value={formData.start_time}
                    onChange={(e) =>
                      setFormData({ ...formData, start_time: e.target.value })
                    }
                    className="w-full bg-slate-50 text-slate-800 border border-slate-200 rounded-xl p-3 pl-10 focus:ring-2 focus:ring-orange-500 focus:bg-white outline-none transition-all font-medium"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1.5">
                  Jam Selesai
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Clock size={18} className="text-slate-400" />
                  </div>
                  <input
                    type="time"
                    required
                    value={formData.end_time}
                    onChange={(e) =>
                      setFormData({ ...formData, end_time: e.target.value })
                    }
                    className="w-full bg-slate-50 text-slate-800 border border-slate-200 rounded-xl p-3 pl-10 focus:ring-2 focus:ring-orange-500 focus:bg-white outline-none transition-all font-medium"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1.5">
                Alasan Peminjaman
              </label>
              <div className="relative">
                <div className="absolute top-3 left-3 pointer-events-none">
                  <FileText size={18} className="text-slate-400" />
                </div>
                <textarea
                  required
                  rows="3"
                  value={formData.purpose}
                  onChange={(e) =>
                    setFormData({ ...formData, purpose: e.target.value })
                  }
                  className="w-full bg-slate-50 text-slate-800 border border-slate-200 rounded-xl p-3 pl-10 focus:ring-2 focus:ring-orange-500 focus:bg-white outline-none transition-all font-medium"
                  placeholder="Ketik keperluan peminjaman di sini..."
                ></textarea>
              </div>
            </div>

            <motion.button
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              type="submit"
              disabled={isLoading}
              className="w-full bg-orange-500 hover:bg-orange-400 disabled:bg-orange-300 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-orange-500/30 transition-colors flex justify-center items-center"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                "Ajukan Peminjaman"
              )}
            </motion.button>
          </form>
        </div>
      </motion.div>

      {/* NOTIFIKASI FLOATING KANAN BAWAH */}
      <AnimatePresence>
        {message.text && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            role={message.type === "error" ? "alert" : "status"}
            aria-live="polite"
            className="fixed bottom-6 right-6 z-50 flex items-center justify-between gap-4 min-w-[300px] sm:min-w-[340px] max-w-md px-4 py-3.5 rounded-xl bg-[#1E293B] text-white shadow-2xl shadow-slate-900/30 border border-slate-700/60"
          >
            <div className="flex items-center gap-3">
              {message.type === "success" ? (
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
                {message.text}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setMessage({ type: "", text: "" })}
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
