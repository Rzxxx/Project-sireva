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
  Search,
  Tag,
  Info,
  ZoomIn,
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
  const [selectedCategory, setSelectedCategory] = useState("");
  const [roomSearch, setRoomSearch] = useState("");
  const [previewImage, setPreviewImage] = useState(null);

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

  const activeFacilities = facilities.filter((f) => Boolean(f.is_active));

  const categories = [
    ...new Set(activeFacilities.map((f) => f.type).filter(Boolean)),
  ];

  const filteredRooms = activeFacilities.filter((f) => {
    const matchCategory = f.type === selectedCategory;
    const keyword = roomSearch.trim().toLowerCase();
    const matchKeyword =
      !keyword ||
      f.name?.toLowerCase().includes(keyword) ||
      f.description?.toLowerCase().includes(keyword);
    return matchCategory && matchKeyword;
  });

  const selectedFacility = activeFacilities.find(
    (f) => String(f.id) === String(formData.facility_id),
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage({ type: "", text: "" });

    if (!formData.facility_id) {
      setMessage({
        type: "error",
        text: "Silakan pilih kategori dan ruangan terlebih dahulu.",
      });
      return;
    }

    if (formData.end_time <= formData.start_time) {
      setMessage({
        type: "error",
        text: "Jam selesai harus lebih akhir dari jam mulai.",
      });
      return;
    }

    if (parseInt(formData.participants, 10) < 10) {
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
      setSelectedCategory("");
      setRoomSearch("");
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
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold text-[#1E293B] mb-1.5 tracking-tight">
            Formulir Reservasi
          </h1>
          <p className="text-slate-500 text-[15px]">
            Ajukan peminjaman ruangan atau fasilitas kampus.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label
              htmlFor="category-select"
              className="block text-sm font-bold text-[#1E293B] mb-1.5"
            >
              Kategori Fasilitas
            </label>
            <p className="text-xs text-slate-500 mb-2.5">
              Pilih kategori sesuai kebutuhan reservasi.
            </p>
            <select
              id="category-select"
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setRoomSearch("");
                setFormData((prev) => ({ ...prev, facility_id: "" }));
              }}
              className="w-full bg-white text-slate-800 border border-slate-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-orange-500/30 focus:border-orange-400 outline-none transition-all cursor-pointer font-medium text-sm"
            >
              <option value="">-- Pilih Kategori Fasilitas --</option>
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-bold text-[#1E293B] mb-1.5">
              Pilih Ruangan
            </label>
            <p className="text-xs text-slate-500 mb-2.5">
              Daftar ruangan akan menyesuaikan kategori yang dipilih.
            </p>

            {!selectedCategory ? (
              <div className="bg-slate-50 border border-dashed border-slate-200 rounded-xl py-8 px-4 text-center text-sm text-slate-400 font-medium">
                Pilih kategori fasilitas terlebih dahulu untuk melihat daftar
                ruangan.
              </div>
            ) : (
              <div className="bg-slate-50/80 border border-slate-200 rounded-2xl p-4 space-y-3">
                <div className="relative flex items-center">
                  <Search
                    size={16}
                    className="absolute left-3.5 text-slate-400 pointer-events-none"
                  />
                  <input
                    type="text"
                    value={roomSearch}
                    onChange={(e) => setRoomSearch(e.target.value)}
                    placeholder="Cari nama atau keterangan ruangan..."
                    aria-label="Cari ruangan"
                    className="w-full bg-white text-slate-800 placeholder:text-slate-400 text-sm font-medium border border-slate-200 rounded-xl py-2.5 pl-10 pr-9 focus:border-orange-400 focus:ring-2 focus:ring-orange-500/20 outline-none transition-all"
                  />
                  {roomSearch && (
                    <button
                      type="button"
                      onClick={() => setRoomSearch("")}
                      aria-label="Hapus pencarian ruangan"
                      className="absolute right-3 text-slate-400 hover:text-slate-600 text-sm font-bold leading-none"
                    >
                      ×
                    </button>
                  )}
                </div>

                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-0.5">
                  {filteredRooms.length} Ruangan Ditemukan
                </p>

                {filteredRooms.length === 0 ? (
                  <p className="text-sm text-slate-400 text-center py-5 font-medium">
                    Tidak ada ruangan yang cocok dengan kata kunci tersebut.
                  </p>
                ) : (
                  <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
                    {filteredRooms.map((room) => {
                      const isSelected =
                        String(formData.facility_id) === String(room.id);

                      return (
                        <button
                          key={room.id}
                          type="button"
                          onClick={() =>
                            setFormData((prev) => ({
                              ...prev,
                              facility_id: room.id,
                            }))
                          }
                          className={`w-full text-left px-4 py-3 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                            isSelected
                              ? "bg-orange-50 border-orange-400 text-[#1E293B] shadow-sm"
                              : "bg-white border-slate-200/90 hover:border-orange-300 hover:bg-orange-50/40 text-slate-700"
                          }`}
                        >
                          <span className="font-semibold text-sm">
                            {room.name}
                          </span>

                          <span
                            className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                              isSelected
                                ? "border-orange-500 bg-orange-500"
                                : "border-slate-300 bg-white"
                            }`}
                          >
                            {isSelected && (
                              <span className="w-1.5 h-1.5 rounded-full bg-white" />
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          <AnimatePresence>
            {selectedFacility && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
                className="p-4 rounded-2xl bg-orange-50/60 border border-orange-200/80"
              >
                <div className="flex flex-col sm:flex-row gap-4 items-start">
                  {selectedFacility.image_url && (
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewImage({
                          url: selectedFacility.image_url,
                          name: selectedFacility.name,
                          type: selectedFacility.type,
                        })
                      }
                      className="relative group w-full sm:w-60 aspect-video rounded-xl overflow-hidden border border-orange-200/80 bg-slate-100 shrink-0 cursor-zoom-in focus:outline-none focus:ring-2 focus:ring-orange-500"
                      title="Klik untuk memperbesar foto ruangan"
                    >
                      <img
                        src={selectedFacility.image_url}
                        alt={`Preview ${selectedFacility.name}`}
                        onError={(e) => {
                          e.currentTarget.parentElement.style.display = "none";
                        }}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <span className="absolute bottom-2 right-2 bg-slate-900/75 text-white text-[11px] font-semibold px-2 py-1 rounded-lg flex items-center gap-1 backdrop-blur-xs">
                        <ZoomIn size={12} /> Perbesar
                      </span>
                    </button>
                  )}

                  <div className="flex-1 min-w-0 w-full space-y-2.5">
                    <div className="flex items-start justify-between gap-3 flex-wrap">
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-orange-600 mb-0.5">
                          Informasi Ruangan Terpilih
                        </p>
                        <h3 className="font-extrabold text-[#1E293B] text-base">
                          {selectedFacility.name}
                        </h3>
                      </div>

                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        Tersedia
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                      <Tag size={13} className="text-orange-500 shrink-0" />
                      <span>{selectedFacility.type}</span>
                    </div>

                    <div className="pt-2 border-t border-orange-200/60 flex items-start gap-2 text-xs text-slate-600 leading-relaxed">
                      <Info
                        size={14}
                        className="text-orange-500 shrink-0 mt-0.5"
                      />
                      <p>
                        {selectedFacility.description?.trim()
                          ? selectedFacility.description
                          : "Tidak ada deskripsi atau catatan tambahan untuk fasilitas ini."}
                      </p>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1.5">
                Tanggal
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <CalendarDays size={17} className="text-slate-400" />
                </div>
                <input
                  type="date"
                  required
                  value={formData.date}
                  onChange={(e) =>
                    setFormData({ ...formData, date: e.target.value })
                  }
                  className="w-full bg-slate-50 text-slate-800 border border-slate-200 rounded-xl py-3 pl-10 pr-3 focus:ring-2 focus:ring-orange-500/30 focus:border-orange-400 focus:bg-white outline-none transition-all font-medium text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1.5">
                Jumlah Peserta
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <Users size={17} className="text-slate-400" />
                </div>
                <input
                  type="number"
                  min="10"
                  required
                  value={formData.participants}
                  onChange={(e) =>
                    setFormData({ ...formData, participants: e.target.value })
                  }
                  className="w-full bg-slate-50 text-slate-800 border border-slate-200 rounded-xl py-3 pl-10 pr-3 focus:ring-2 focus:ring-orange-500/30 focus:border-orange-400 focus:bg-white outline-none transition-all font-medium text-sm"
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
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <Clock size={17} className="text-slate-400" />
                </div>
                <input
                  type="time"
                  required
                  value={formData.start_time}
                  onChange={(e) =>
                    setFormData({ ...formData, start_time: e.target.value })
                  }
                  className="w-full bg-slate-50 text-slate-800 border border-slate-200 rounded-xl py-3 pl-10 pr-3 focus:ring-2 focus:ring-orange-500/30 focus:border-orange-400 focus:bg-white outline-none transition-all font-medium text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1.5">
                Jam Selesai
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <Clock size={17} className="text-slate-400" />
                </div>
                <input
                  type="time"
                  required
                  value={formData.end_time}
                  onChange={(e) =>
                    setFormData({ ...formData, end_time: e.target.value })
                  }
                  className="w-full bg-slate-50 text-slate-800 border border-slate-200 rounded-xl py-3 pl-10 pr-3 focus:ring-2 focus:ring-orange-500/30 focus:border-orange-400 focus:bg-white outline-none transition-all font-medium text-sm"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1.5">
              Alasan Peminjaman
            </label>
            <div className="relative">
              <div className="absolute top-3.5 left-3.5 pointer-events-none">
                <FileText size={17} className="text-slate-400" />
              </div>
              <textarea
                required
                rows="3"
                value={formData.purpose}
                onChange={(e) =>
                  setFormData({ ...formData, purpose: e.target.value })
                }
                className="w-full bg-slate-50 text-slate-800 border border-slate-200 rounded-xl py-3 pl-10 pr-3 focus:ring-2 focus:ring-orange-500/30 focus:border-orange-400 focus:bg-white outline-none transition-all font-medium text-sm resize-none"
                placeholder="Ketik keperluan peminjaman di sini..."
              ></textarea>
            </div>
          </div>

          <motion.button
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.98 }}
            type="submit"
            disabled={isLoading}
            className="w-full bg-orange-500 hover:bg-orange-400 disabled:bg-orange-300 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-orange-500/25 transition-colors flex justify-center items-center text-[15px]"
          >
            {isLoading ? (
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
            ) : (
              "Ajukan Peminjaman"
            )}
          </motion.button>
        </form>
      </motion.div>

      {/* NOTIFIKASI */}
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

      {/* MODAL ZOOM-IN PREVIEW FASILITAS */}
      <AnimatePresence>
        {previewImage && (
          <div
            onClick={() => setPreviewImage(null)}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/75 backdrop-blur-xs"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.18 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white w-full max-w-3xl rounded-2xl overflow-hidden shadow-2xl border border-slate-200"
            >
              <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100">
                <div>
                  <h3 className="font-extrabold text-[#1E293B] text-base">
                    {previewImage.name}
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    {previewImage.type}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewImage(null)}
                  className="text-slate-400 hover:text-slate-700 bg-slate-100 hover:bg-slate-200 p-1.5 rounded-lg transition-colors"
                  aria-label="Tutup preview foto"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="bg-slate-950 aspect-video w-full">
                <img
                  src={previewImage.url}
                  alt={previewImage.name}
                  className="w-full h-full object-contain"
                />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
