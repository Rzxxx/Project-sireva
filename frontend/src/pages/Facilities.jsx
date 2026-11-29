import { useState, useEffect, useContext } from "react";
import { AuthContext } from "../context/context";
import api from "../lib/axios";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  Trash2,
  X,
  AlertCircle,
  Pencil,
  CheckCircle2,
  Search,
} from "lucide-react";

export default function Facilities() {
  const [facilities, setFacilities] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    type: "Ruang Perkuliahan & Pembelajaran",
    description: "",
  });
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const { user } = useContext(AuthContext);

  const openAddModal = () => {
    setEditingId(null);
    setFormData({
      name: "",
      type: "Ruang Kelas",
      description: "",
      is_active: true,
    });
    setError("");
    setIsModalOpen(true);
  };

  const openEditModal = (facility) => {
    setEditingId(facility.id);
    setFormData({
      name: facility.name,
      type: facility.type,
      description: facility.description || "",
      is_active: facility.is_active,
    });
    setError("");
    setIsModalOpen(true);
  };

  const canManage =
    user?.roles?.includes("Admin") || user?.roles?.includes("Petugas");

  const fetchFacilities = async () => {
    try {
      const response = await api.get("/facilities");
      setFacilities(response.data);
    } catch (err) {
      console.error("Gagal mengambil data fasilitas", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const loadData = async () => {
      await fetchFacilities();
    };
    loadData();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    try {
      if (editingId) {
        await api.put(`/facilities/${editingId}`, formData);
        setNotification({
          type: "success",
          text: "Fasilitas berhasil diperbarui!",
        });
      } else {
        await api.post("/facilities", formData);
        setNotification({
          type: "success",
          text: "Fasilitas berhasil ditambahkan!",
        });
      }
      setIsModalOpen(false);
      fetchFacilities();
    } catch (err) {
      setError(
        err.response?.data?.message || "Terjadi kesalahan saat menyimpan data",
      );
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm("Yakin ingin menghapus fasilitas ini?")) {
      try {
        await api.delete(`/facilities/${id}`);
        setNotification({
          type: "success",
          text: "Fasilitas berhasil dihapus!",
        });
        fetchFacilities();
      } catch {
        alert("Gagal menghapus fasilitas");
      }
    }
  };

  const [notification, setNotification] = useState({ type: "", text: "" });
  useEffect(() => {
    if (notification.text) {
      const timer = setTimeout(
        () => setNotification({ type: "", text: "" }),
        4000,
      );
      return () => clearTimeout(timer);
    }
  }, [notification]);

  const [searchQuery, setSearchQuery] = useState("");
  const [filterCategory, setFilterCategory] = useState("Semua");

  const filteredFacilities = facilities.filter((facility) => {
    const matchesSearch = facility.name
      .toLowerCase()
      .includes(searchQuery.toLowerCase());
    const matchesCategory =
      filterCategory === "Semua" || facility.type === filterCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-5xl"
    >
      {/* HEADER HALAMAN */}
      <div className="flex flex-col xl:flex-row justify-between items-start xl:items-end mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-[#1E293B] mb-2 tracking-tight">
            Kelola Ruangan
          </h1>
          <p className="text-slate-500">
            Atur daftar fasilitas yang dapat dipinjam.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-3 w-full xl:w-auto">
          {/* INPUT PENCARIAN */}
          <div className="relative w-full sm:w-64">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search size={18} className="text-slate-400" />
            </div>
            <input
              type="text"
              placeholder="Cari fasilitas..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-white text-slate-700 border border-slate-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-all shadow-sm text-sm font-medium"
            />
          </div>

          {/* FILTER KATEGORI */}
          <div className="relative w-full sm:w-56">
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="w-full bg-white text-slate-700 border border-slate-200 rounded-xl p-2.5 focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none cursor-pointer appearance-none shadow-sm text-sm font-medium"
            >
              <option value="Semua">Semua Kategori</option>
              <option value="Ruang Perkuliahan & Pembelajaran">
                Ruang Perkuliahan & Pembelajaran
              </option>
              <option value="Ruang Pertemuan & Rapat">
                Ruang Pertemuan & Rapat
              </option>
              <option value="Ruang Acara & Serbaguna">
                Ruang Acara & Serbaguna
              </option>
              <option value="Ruang Praktikum, Riset & Kreatif">
                Ruang Praktikum, Riset & Kreatif
              </option>
              <option value="Ruang Kemahasiswaan, Olahraga & Kesenian">
                Ruang Kemahasiswaan, Olahraga & Kesenian
              </option>
            </select>
            {/* Custom Arrow untuk Select */}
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

          {canManage && (
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => openAddModal(true)}
              className="w-full sm:w-auto bg-orange-500 hover:bg-orange-400 text-white font-bold py-2.5 px-5 rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-orange-500/30 transition-all whitespace-nowrap text-sm">
              <Plus size={18} /> Tambah Fasilitas
            </motion.button>
          )}
        </div>
      </div>

      {/* Tabel Data - Tema Terang */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-slate-600">
            <thead className="bg-slate-50 text-slate-500 text-sm border-b border-slate-200">
              <tr>
                <th className="px-6 py-4 font-bold">Nama Fasilitas</th>
                <th className="px-6 py-4 font-bold">Kategori</th>
                <th className="px-6 py-4 font-bold">Status</th>
                {canManage && (
                  <th className="px-6 py-4 font-bold text-right">Aksi</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td
                    colSpan="4"
                    className="text-center py-10 text-slate-400 animate-pulse font-medium"
                  >
                    Memuat data...
                  </td>
                </tr>
              ) : filteredFacilities.length === 0 ? (
                <tr>
                  <td
                    colSpan="4"
                    className="text-center py-10 text-slate-400 font-medium"
                  >
                    Fasilitas tidak ditemukan...
                  </td>
                </tr>
              ) : (
                filteredFacilities.map((facility, index) => (
                  <motion.tr
                    key={facility.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="hover:bg-slate-50/80 transition-colors group"
                  >
                    <td className="px-6 py-4 font-bold text-[#1E293B]">
                      {facility.name}
                    </td>
                    <td className="px-6 py-4">
                      <span className="bg-slate-100 text-slate-600 py-1.5 px-3 rounded-full text-xs font-bold">
                        {facility.type}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`text-xs font-bold px-2.5 py-1 rounded-md ${facility.is_active ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"}`}
                      >
                        {facility.is_active ? "Aktif" : "Nonaktif"}
                      </span>
                    </td>
                    {canManage && (
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <motion.button
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.9 }}
                            onClick={() => openEditModal(facility)}
                            className="text-orange-500 hover:text-orange-600 p-2 bg-orange-50 hover:bg-orange-100 rounded-lg transition-colors"
                            title="Edit Fasilitas"
                          >
                            <Pencil size={18} />
                          </motion.button>

                          <motion.button
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.9 }}
                            onClick={() => handleDelete(facility.id)}
                            className="text-rose-500 hover:text-rose-600 p-2 bg-rose-50 hover:bg-rose-100 rounded-lg transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
                          >
                            <Trash2 size={18} />
                          </motion.button>
                        </div>
                      </td>
                    )}
                  </motion.tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* NOTIFIKASI */}
      <AnimatePresence>
        {notification.text && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className={`mb-6 p-4 rounded-xl flex items-center gap-2 border font-medium ${
              notification.type === "success"
                ? "bg-emerald-50 text-emerald-600 border-emerald-100"
                : "bg-rose-50 text-rose-600 border-rose-100"
            }`}
          >
            {notification.type === "success" ? (
              <CheckCircle2 size={20} />
            ) : (
              <AlertCircle size={20} />
            )}
            {notification.text}
          </motion.div>
        )}
      </AnimatePresence>

      {/* MODAL TAMBAH FASILITAS - Tema Terang */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white w-full max-w-md rounded-2xl shadow-2xl p-6 relative overflow-hidden"
            >
              {/* Aksen garis atas Orange */}
              <div className="absolute top-0 left-0 w-full h-1.5 bg-orange-500"></div>

              <div className="flex justify-between items-center mb-6 mt-2">
                <h2 className="text-xl font-extrabold text-[#1E293B]">
                  Tambah Fasilitas
                </h2>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="text-slate-400 hover:text-slate-700 bg-slate-50 hover:bg-slate-100 p-1.5 rounded-lg transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              {error && (
                <motion.div
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="bg-rose-50 text-rose-500 p-3 rounded-lg mb-5 text-sm flex gap-2 items-center border border-rose-100"
                >
                  <AlertCircle size={16} /> {error}
                </motion.div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">
                    Nama Fasilitas
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    className="w-full bg-slate-50 text-slate-800 border border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-orange-500 focus:bg-white outline-none transition-all"
                    placeholder="Contoh: Lab Komputer..."
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">
                    Kategori
                  </label>
                  <select
                    value={formData.type}
                    onChange={(e) =>
                      setFormData({ ...formData, type: e.target.value })
                    }
                    className="w-full bg-slate-50 text-slate-800 border border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-orange-500 focus:bg-white outline-none transition-all cursor-pointer"
                  >
                    <option value="Ruang Perkuliahan & Pembelajaran">
                      Ruang Perkuliahan & Pembelajaran
                    </option>
                    <option value="Ruang Pertemuan & Rapat">
                      Ruang Pertemuan & Rapat
                    </option>
                    <option value="Ruang Acara & Serbaguna">
                      Ruang Acara & Serbaguna
                    </option>
                    <option value="Ruang Praktikum, Riset & Kreatif">
                      Ruang Praktikum, Riset & Kreatif
                    </option>
                    <option value="Ruang Kemahasiswaan, Olahraga & Kesenian">
                      Ruang Kemahasiswaan, Olahraga & Kesenian
                    </option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">
                    Deskripsi (Opsional)
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) =>
                      setFormData({ ...formData, description: e.target.value })
                    }
                    className="w-full bg-slate-50 text-slate-800 border border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-orange-500 focus:bg-white outline-none transition-all"
                    placeholder="Kapasitas 30 orang..."
                    rows="2"
                  ></textarea>
                </div>
                <div className="pt-4 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-5 py-2.5 text-slate-500 font-bold hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors"
                  >
                    Batal
                  </button>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    type="submit"
                    className="bg-orange-500 hover:bg-orange-400 text-white font-bold px-6 py-2.5 rounded-xl shadow-lg shadow-orange-500/30 transition-colors"
                  >
                    Simpan
                  </motion.button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
