import { useState, useEffect, useContext, useRef } from "react";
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
  ImagePlus,
  Image as ImageIcon,
} from "lucide-react";

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_SIZE = 2 * 1024 * 1024;

function getErrorMessage(err, fallback) {
  if (!err.response) return "Tidak dapat terhubung ke server. Coba lagi.";
  const data = err.response.data;

  if (data?.errors) {
    const all = Object.values(data.errors).flat();
    if (all.length) return all.join(" ");
  }
  return data?.message || fallback;
}

export default function Facilities() {
  const [facilities, setFacilities] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    type: "Ruang Perkuliahan & Pembelajaran",
    description: "",
    is_active: true,
  });

  // State khusus foto fasilitas
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [removeImage, setRemoveImage] = useState(false);
  const fileInputRef = useRef(null);

  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const { user } = useContext(AuthContext);

  const revokeBlobUrl = (url) => {
    if (url && url.startsWith("blob:")) {
      URL.revokeObjectURL(url);
    }
  };

  const closeModal = () => {
    if (isSubmitting) return;
    revokeBlobUrl(imagePreview);
    setImageFile(null);
    setImagePreview(null);
    setRemoveImage(false);
    setError("");
    setIsModalOpen(false);
  };

  const openAddModal = () => {
    revokeBlobUrl(imagePreview);
    setEditingId(null);
    setFormData({
      name: "",
      type: "Ruang Perkuliahan & Pembelajaran",
      description: "",
      is_active: true,
    });
    setImageFile(null);
    setImagePreview(null);
    setRemoveImage(false);
    setError("");
    setIsModalOpen(true);
  };

  const openEditModal = (facility) => {
    revokeBlobUrl(imagePreview);
    setEditingId(facility.id);
    setFormData({
      name: facility.name,
      type: facility.type,
      description: facility.description || "",
      is_active: !!facility.is_active,
    });
    setImageFile(null);
    setImagePreview(facility.image_url || null);
    setRemoveImage(false);
    setError("");
    setIsModalOpen(true);
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setError("Format foto harus berupa JPG, PNG, atau WEBP.");
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setError("Ukuran foto maksimal 2 MB.");
      return;
    }

    setError("");
    revokeBlobUrl(imagePreview);
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
    setRemoveImage(false);
  };

  const handleRemoveImage = () => {
    revokeBlobUrl(imagePreview);
    setImageFile(null);
    setImagePreview(null);
    if (editingId) {
      setRemoveImage(true);
    }
  };

  const canManage = user?.roles?.includes("Admin");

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
    if (isSubmitting) return;
    setError("");
    setIsSubmitting(true);

    const payload = new FormData();
    payload.append("name", formData.name);
    payload.append("type", formData.type);
    payload.append("description", formData.description || "");

    if (imageFile) {
      payload.append("image", imageFile);
    }

    try {
      if (editingId) {
        payload.append("_method", "PUT");
        payload.append("is_active", formData.is_active ? "1" : "0");
        if (removeImage && !imageFile) {
          payload.append("remove_image", "1");
        }

        await api.post(`/facilities/${editingId}`, payload, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        setNotification({
          type: "success",
          text: "Fasilitas berhasil diperbarui!",
        });
      } else {
        payload.append("is_active", "1");

        await api.post("/facilities", payload, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        setNotification({
          type: "success",
          text: "Fasilitas berhasil ditambahkan!",
        });
      }

      revokeBlobUrl(imagePreview);
      setImageFile(null);
      setImagePreview(null);
      setRemoveImage(false);
      setIsModalOpen(false);
      fetchFacilities();
    } catch (err) {
      setError(getErrorMessage(err, "Terjadi kesalahan saat menyimpan data"));
    } finally {
      setIsSubmitting(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await api.delete(`/facilities/${deleteTarget.id}`);
      setNotification({
        type: "success",
        text: "Fasilitas berhasil dihapus!",
      });
      setDeleteTarget(null);
      fetchFacilities();
    } catch (err) {
      setNotification({
        type: "error",
        text: getErrorMessage(err, "Gagal menghapus fasilitas"),
      });
      setDeleteTarget(null);
    } finally {
      setIsDeleting(false);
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
    <>
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-5xl"
      >
        {/* HEADER HALAMAN */}
        <div className="flex flex-col xl:flex-row justify-between items-start xl:items-end mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-[#1E293B] mb-2 tracking-tight">
              Kelola Fasilitas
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
                onClick={openAddModal}
                className="w-full sm:w-auto bg-orange-500 hover:bg-orange-400 text-white font-bold py-2.5 px-5 rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-orange-500/30 transition-all whitespace-nowrap text-sm"
              >
                <Plus size={18} /> Tambah Fasilitas
              </motion.button>
            )}
          </div>
        </div>

        {/* Tabel Data - Tema Terang */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full table-fixed min-w-[700px] text-left text-slate-600">
              <thead className="bg-slate-50 text-slate-500 text-sm border-b border-slate-200">
                <tr>
                  <th className="w-[34%] px-6 py-4 font-bold">Nama Fasilitas</th>
                  <th className="w-[36%] px-6 py-4 font-bold">
                    Kategori Fasilitas
                  </th>
                  <th className="w-[14%] px-6 py-4 font-bold">Status</th>
                  {canManage && (
                    <th className="w-[16%] px-6 py-4 font-bold text-center">
                      Tindakan
                    </th>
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
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          {facility.image_url ? (
                            <img
                              src={facility.image_url}
                              alt={facility.name}
                              className="w-14 aspect-video rounded-lg object-cover border border-slate-200 shrink-0 bg-slate-100"
                            />
                          ) : (
                            <div
                              title="Belum ada foto ruangan"
                              className="w-14 aspect-video rounded-lg border border-dashed border-slate-200 bg-slate-50 flex items-center justify-center text-slate-300 shrink-0"
                            >
                              <ImageIcon size={15} />
                            </div>
                          )}
                          <span className="font-bold text-[#1E293B] truncate">
                            {facility.name}
                          </span>
                        </div>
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
                          <div className="flex items-center justify-center gap-2">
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
                              onClick={() => setDeleteTarget(facility)}
                              className="text-rose-500 hover:text-rose-600 p-2 bg-rose-50 hover:bg-rose-100 rounded-lg transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
                              title="Hapus Fasilitas"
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

        {/* MODAL TAMBAH / EDIT FASILITAS */}
        <AnimatePresence>
          {isModalOpen && (
            <div
              onClick={closeModal}
              className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                onClick={(e) => e.stopPropagation()}
                className="bg-white w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl shadow-2xl p-6 relative"
              >
                {/* Aksen garis atas Orange */}
                <div className="absolute top-0 left-0 w-full h-1.5 bg-orange-500"></div>

                <div className="flex justify-between items-center mb-5 mt-2">
                  <h2 className="text-xl font-extrabold text-[#1E293B]">
                    {editingId ? "Edit Fasilitas" : "Tambah Fasilitas"}
                  </h2>
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={closeModal}
                    className="text-slate-400 hover:text-slate-700 bg-slate-50 hover:bg-slate-100 p-1.5 rounded-lg transition-colors disabled:opacity-50"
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
                    <AlertCircle size={16} className="shrink-0" /> {error}
                  </motion.div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                  {/* UNGGAH & PREVIEW FOTO RUANGAN (16:9 / 1280x720) */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-sm font-bold text-slate-700">
                        Foto Ruangan (Opsional)
                      </label>
                      <span className="text-[11px] font-semibold text-slate-400">
                        1280 × 720 px (16:9)
                      </span>
                    </div>

                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleImageChange}
                      className="hidden"
                    />

                    {imagePreview ? (
                      <div className="space-y-2">
                        <div className="relative aspect-video w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                          <img
                            src={imagePreview}
                            alt="Preview foto ruangan"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            disabled={isSubmitting}
                            onClick={() => fileInputRef.current?.click()}
                            className="text-xs font-bold text-orange-600 hover:text-orange-700 bg-orange-50 hover:bg-orange-100 px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50"
                          >
                            Ganti Foto
                          </button>
                          <button
                            type="button"
                            disabled={isSubmitting}
                            onClick={handleRemoveImage}
                            className="text-xs font-bold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50"
                          >
                            Hapus Foto
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={() => fileInputRef.current?.click()}
                        className="w-full aspect-video rounded-xl border-2 border-dashed border-slate-200 hover:border-orange-400 bg-slate-50 hover:bg-orange-50/40 transition-all flex flex-col items-center justify-center gap-1.5 p-4 text-center cursor-pointer group disabled:opacity-50"
                      >
                        <div className="w-10 h-10 rounded-full bg-white border border-slate-200 group-hover:border-orange-200 group-hover:text-orange-500 text-slate-400 flex items-center justify-center shadow-2xs transition-colors">
                          <ImagePlus size={20} />
                        </div>
                        <p className="text-sm font-bold text-slate-700 group-hover:text-orange-600 transition-colors">
                          Pilih foto ruangan
                        </p>
                        <p className="text-xs text-slate-400">
                          JPG, PNG, atau WEBP • Maks. 2 MB
                        </p>
                      </button>
                    )}
                  </div>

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
                        setFormData({
                          ...formData,
                          description: e.target.value,
                        })
                      }
                      className="w-full bg-slate-50 text-slate-800 border border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-orange-500 focus:bg-white outline-none transition-all"
                      placeholder="Lokasi Gedung A, Kapasitas 40 orang."
                      rows="2"
                    ></textarea>
                  </div>
                  {editingId && (
                    <div className="flex items-center justify-between gap-4 bg-slate-50 border border-slate-200 rounded-xl p-3">
                      <div>
                        <p
                          id="status-label"
                          className="text-sm font-bold text-slate-700"
                        >
                          Status Fasilitas
                        </p>
                        <p className="text-xs text-slate-500 font-medium">
                          {formData.is_active
                            ? "Aktif: dapat dipinjam & digunakan."
                            : "Nonaktif: sedang tidak tersedia."}
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={!!formData.is_active}
                        aria-labelledby="status-label"
                        onClick={() =>
                          setFormData({
                            ...formData,
                            is_active: !formData.is_active,
                          })
                        }
                        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2 ${
                          formData.is_active ? "bg-emerald-500" : "bg-slate-300"
                        }`}
                      >
                        <span
                          className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                            formData.is_active
                              ? "translate-x-5"
                              : "translate-x-0.5"
                          }`}
                        />
                      </button>
                    </div>
                  )}
                  <div className="pt-4 flex justify-end gap-3">
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={closeModal}
                      className="px-5 py-2.5 text-slate-500 font-bold hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors disabled:opacity-50"
                    >
                      Batal
                    </button>
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      type="submit"
                      disabled={isSubmitting}
                      className="bg-orange-500 hover:bg-orange-400 disabled:bg-orange-300 text-white font-bold px-6 py-2.5 rounded-xl shadow-lg shadow-orange-500/30 transition-colors"
                    >
                      {isSubmitting
                        ? "Menyimpan..."
                        : editingId
                          ? "Simpan Perubahan"
                          : "Simpan"}
                    </motion.button>
                  </div>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* MODAL KONFIRMASI HAPUS FASILITAS */}
        <AnimatePresence>
          {deleteTarget && (
            <div
              onClick={() => !isDeleting && setDeleteTarget(null)}
              className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 15 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 15 }}
                onClick={(e) => e.stopPropagation()}
                className="bg-white w-full max-w-md rounded-2xl shadow-2xl p-6 relative"
              >
                <div className="flex justify-between items-start gap-4 mb-2">
                  <h2 className="text-xl font-extrabold text-[#1E293B]">
                    Hapus fasilitas?
                  </h2>
                  <button
                    type="button"
                    disabled={isDeleting}
                    onClick={() => setDeleteTarget(null)}
                    className="text-slate-500 hover:text-slate-700 bg-slate-100 hover:bg-slate-200 p-1.5 rounded-full transition-colors disabled:opacity-50"
                    aria-label="Tutup modal"
                  >
                    <X size={16} />
                  </button>
                </div>

                <p className="text-sm text-slate-500 leading-relaxed mb-6">
                  Tindakan ini akan menghapus{" "}
                  <span className="font-semibold text-[#1E293B]">
                    “{deleteTarget.name}”
                  </span>{" "}
                  secara permanen.
                  <br />
                  Tindakan ini tidak dapat dibatalkan.
                </p>

                <div className="flex justify-end gap-3">
                  <button
                    type="button"
                    disabled={isDeleting}
                    onClick={() => setDeleteTarget(null)}
                    className="px-5 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-[#1E293B] font-bold rounded-xl transition-colors text-sm disabled:opacity-50"
                  >
                    Batal
                  </button>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    type="button"
                    disabled={isDeleting}
                    onClick={confirmDelete}
                    className="px-5 py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-xl shadow-lg shadow-rose-500/25 transition-colors text-sm disabled:opacity-50"
                  >
                    {isDeleting ? "Menghapus..." : "Hapus fasilitas"}
                  </motion.button>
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
            role="status"
            aria-live="polite"
            className="fixed bottom-6 right-6 z-50 flex items-center justify-between gap-4 min-w-[300px] sm:min-w-[340px] max-w-md px-4 py-3.5 rounded-xl bg-[#1E293B] text-white shadow-2xl shadow-slate-900/30 border border-slate-700/60"
          >
            <div className="flex items-center gap-3">
              {notification.type === "success" ? (
                <span className="w-5 h-5 rounded-full bg-emerald-500 flex items-center justify-center shrink-0">
                  <CheckCircle2
                    size={24}
                    strokeWidth={2.2}
                    className="fill-emerald-500 text-[#1E293B] shrink-0"
                  />
                </span>
              ) : (
                <span className="w-5 h-5 rounded-full bg-rose-500 flex items-center justify-center shrink-0">
                  <AlertCircle
                    size={22}
                    strokeWidth={2.2}
                    className="fill-rose-500 text-[#1E293B] shrink-0"
                  />
                </span>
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

