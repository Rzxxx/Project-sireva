import { useState, useEffect, useContext } from "react";
import { AuthContext } from "../context/context";
import api from "../lib/axios";
import {
  ShieldCheck,
  Plus,
  X,
  AlertCircle,
  CheckCircle2,
  Trash2,
  Pencil,
  Search,
  Eye,
  EyeOff,
  Lock,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

function getErrorMessage(err, fallback) {
  if (!err.response) return "Tidak dapat terhubung ke server. Coba lagi.";
  const data = err.response.data;

  if (data?.errors) {
    const all = Object.values(data.errors).flat();
    if (all.length) return all.join(" ");
  }
  return data?.message || fallback;
}

function Field({ id, label, icon: Icon, trailing, className = "", ...props }) {
  return (
    <div>
      {label && (
        <label
          htmlFor={id}
          className="block text-sm font-bold text-slate-700 mb-1.5"
        >
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        {Icon && (
          <Icon
            size={18}
            aria-hidden="true"
            className="absolute left-3.5 text-slate-400 pointer-events-none"
          />
        )}
        <input
          id={id}
          {...props}
          className={`w-full bg-slate-50 text-slate-800 border border-slate-200 rounded-xl py-3 ${
            Icon ? "pl-10" : "px-3"
          } ${
            trailing ? "pr-11" : "pr-3"
          } focus:ring-2 focus:ring-orange-500 focus:bg-white outline-none transition-all font-medium ${className}`}
        />
        {trailing && (
          <div className="absolute right-3 flex items-center">{trailing}</div>
        )}
      </div>
    </div>
  );
}

function PasswordField(props) {
  const [show, setShow] = useState(false);
  return (
    <Field
      {...props}
      icon={Lock}
      type={show ? "text" : "password"}
      trailing={
        <button
          type="button"
          onClick={() => setShow((v) => !v)}
          aria-label={show ? "Sembunyikan password" : "Tampilkan password"}
          className="text-slate-500 hover:text-slate-700 p-1"
        >
          {show ? (
            <EyeOff size={18} aria-hidden="true" />
          ) : (
            <Eye size={18} aria-hidden="true" />
          )}
        </button>
      }
    />
  );
}

export default function Pengguna() {
  const [users, setUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const { user: currentUser, setUser } = useContext(AuthContext);

  const [filterRole, setFilterRole] = useState("Semua");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    phone_number: "",
    birth_date: "",
    role: "Mahasiswa",
    identity_number: "",
  });

  const [modalError, setModalError] = useState("");

  const [editTarget, setEditTarget] = useState(null);
  const [editData, setEditData] = useState({
    name: "",
    email: "",
    identity_number: "",
    phone_number: "",
    birth_date: "",
  });
  const [editError, setEditError] = useState("");
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  const fetchUsers = async () => {
    try {
      const response = await api.get("/users");
      setUsers(response.data);
    } catch (err) {
      console.error("Gagal mengambil data user", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const loadData = async () => {
      await fetchUsers();
    };

    loadData();
  }, []);

  const handleRoleChange = async (userId, newRole) => {
    try {
      await api.put(`/users/${userId}/role`, {
        role: newRole,
      });

      await fetchUsers();
      setNotification({
        type: "success",
        text: "Role pengguna berhasil diperbarui!",
      });
    } catch (err) {
      setNotification({
        type: "error",
        text: getErrorMessage(err, "Gagal mengubah role"),
      });
    }
  };

  const handleDeleteUser = async (id, name) => {
    if (
      window.confirm(
        `Apakah Anda yakin ingin menghapus pengguna "${name}"? Tindakan ini tidak dapat dibatalkan.`,
      )
    ) {
      try {
        await api.delete(`/users/${id}`);
        await fetchUsers();
        setNotification({
          type: "success",
          text: "Pengguna berhasil dihapus!",
        });
      } catch (err) {
        setNotification({
          type: "error",
          text: getErrorMessage(err, "Gagal menghapus pengguna"),
        });
      }
    }
  };

  const handleAddUser = async (e) => {
    e.preventDefault();

    setModalError("");

    try {
      await api.post("/users", formData);

      setIsModalOpen(false);

      setFormData({
        name: "",
        email: "",
        password: "",
        role: "Mahasiswa",
        identity_number: "",
        phone_number: "",
        birth_date: "",
      });

      await fetchUsers();

      setNotification({
        type: "success",
        text: "Pengguna baru berhasil ditambahkan!",
      });
    } catch (err) {
      setModalError(
        getErrorMessage(
          err,
          "Gagal menambahkan pengguna. Periksa kembali data Anda.",
        ),
      );
    }
  };

  const openEdit = (u) => {
    setEditError("");
    setEditData({
      name: u.name || "",
      email: u.email || "",
      identity_number: u.identity_number || "",
      phone_number: u.phone_number || "",
      birth_date: u.birth_date ? String(u.birth_date).slice(0, 10) : "",
    });
    setEditTarget(u);
  };

  const handleEditUser = async (e) => {
    e.preventDefault();
    if (isSavingEdit) return;
    setEditError("");
    setIsSavingEdit(true);

    try {
      await api.put(`/users/${editTarget.id}`, {
        name: editData.name,
        email: editData.email,
        identity_number: editData.identity_number || null,
        phone_number: editData.phone_number || null,
        birth_date: editData.birth_date || null,
      });

      if (editTarget.id === currentUser?.id) {
        setUser({
          ...currentUser,
          name: editData.name,
          email: editData.email,
          identity_number: editData.identity_number || null,
          phone_number: editData.phone_number || null,
          birth_date: editData.birth_date || null,
        });
      }

      setEditTarget(null);
      await fetchUsers();
      setNotification({
        type: "success",
        text: "Data pengguna berhasil diperbarui!",
      });
    } catch (err) {
      setEditError(getErrorMessage(err, "Gagal memperbarui data pengguna."));
    } finally {
      setIsSavingEdit(false);
    }
  };

  const [searchQuery, setSearchQuery] = useState("");
  const query = searchQuery.trim().toLowerCase();

  const filteredUsers = users.filter((u) => {
    const userRole =
      u.roles && u.roles.length > 0 ? u.roles[0].name : "Tanpa Role";

    const matchRole = filterRole === "Semua" || userRole === filterRole;
    const matchSearch =
      query === "" ||
      (u.name || "").toLowerCase().includes(query) ||
      (u.email || "").toLowerCase().includes(query) ||
      (u.identity_number || "").toLowerCase().includes(query);

    return matchRole && matchSearch;
  });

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
              Kelola Pengguna
            </h1>
            <p className="text-slate-500">
              Atur informasi dan hak akses pengguna SIREVA.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
            {/* PENCARIAN */}
            <div className="relative w-full sm:w-64">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama, email, atau ID..."
                aria-label="Cari pengguna"
                className="w-full bg-white text-slate-700 font-medium border border-slate-200 rounded-xl py-2.5 pl-10 pr-3 focus:ring-2 focus:ring-orange-500 outline-none shadow-sm"
              />
            </div>

            {/* FILTER ROLE */}
            <div className="relative w-full sm:w-48">
              <select
                value={filterRole}
                onChange={(e) => setFilterRole(e.target.value)}
                className="w-full bg-white text-slate-700 font-semibold border border-slate-200 rounded-xl p-2.5 focus:ring-2 focus:ring-orange-500 outline-none cursor-pointer shadow-sm appearance-none"
              >
                <option value="Semua">Semua Role</option>
                <option value="Admin">Admin</option>
                <option value="Petugas">Petugas</option>
                <option value="Dosen">Dosen</option>
                <option value="Mahasiswa">Mahasiswa</option>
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

            {/* TOMBOL TAMBAH */}
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => {
                setModalError("");
                setIsModalOpen(true);
              }}
              className="bg-orange-500 hover:bg-orange-400 text-white font-bold py-2.5 px-5 rounded-xl flex items-center gap-2 shadow-lg shadow-orange-500/30 transition-all whitespace-nowrap"
            >
              <Plus size={18} /> Tambah
            </motion.button>
          </div>
        </div>

        {/* TABEL PENGGUNA */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-slate-600">
              <thead className="bg-slate-50 text-slate-500 text-sm border-b border-slate-200">
                <tr>
                  <th className="px-6 py-4 font-bold">Nama Pengguna</th>
                  <th className="px-6 py-4 font-bold">Email & ID</th>
                  <th className="px-6 py-4 font-bold">Role Pengguna</th>
                  <th className="px-6 py-4 font-bold text-center">Tindakan</th>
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
                ) : filteredUsers.length === 0 ? (
                  <tr>
                    <td
                      colSpan="4"
                      className="text-center py-10 text-slate-400 font-medium"
                    >
                      {searchQuery
                        ? "Tidak ada pengguna yang cocok dengan pencarian."
                        : "Tidak ada pengguna dengan role ini."}
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((u, index) => {
                    const userRole =
                      u.roles && u.roles.length > 0
                        ? u.roles[0].name
                        : "Tanpa Role";
                    const isSelf = u.id === currentUser?.id;

                    const editButton = (
                      <motion.button
                        type="button"
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={() => openEdit(u)}
                        className="text-orange-600 hover:text-orange-700 p-2.5 bg-orange-50 hover:bg-orange-100 rounded-lg transition-colors"
                        title="Ubah nama, email, dan ID"
                        aria-label={`Ubah data ${u.name}`}
                      >
                        <Pencil size={18} />
                      </motion.button>
                    );

                    let badgeStyle = "bg-slate-100 text-slate-600";
                    if (userRole === "Admin")
                      badgeStyle =
                        "bg-rose-50 text-rose-600 border border-rose-100";
                    if (userRole === "Petugas")
                      badgeStyle =
                        "bg-orange-50 text-orange-600 border border-orange-100";
                    if (userRole === "Mahasiswa")
                      badgeStyle =
                        "bg-sky-50 text-sky-600 border border-sky-100";
                    if (userRole === "Dosen")
                      badgeStyle =
                        "bg-emerald-50 text-emerald-600 border border-emerald-100";

                    return (
                      <motion.tr
                        key={u.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.05 }}
                        className="hover:bg-slate-50/80 transition-colors group"
                      >
                        {/* NAMA */}
                        <td className="px-6 py-4 font-bold text-[#1E293B]">
                          <div className="flex items-center gap-2">
                            {u.name}
                            {isSelf && (
                              <span className="bg-blue-100 text-blue-600 text-[10px] px-2 py-0.5 rounded-full font-bold uppercase">
                                Anda
                              </span>
                            )}
                          </div>
                        </td>

                        {/* EMAIL & IDENTITAS */}
                        <td className="px-6 py-4 text-slate-500 font-medium">
                          <div>{u.email}</div>
                          <div className="text-xs text-slate-400 font-bold">
                            {u.identity_number || "-"}
                          </div>
                        </td>

                        {/* ROLE BADGE */}
                        <td className="px-6 py-4">
                          <span
                            className={`flex items-center gap-1.5 w-max px-3 py-1 rounded-full text-xs font-bold ${badgeStyle}`}
                          >
                            <ShieldCheck size={14} /> {userRole}
                          </span>
                        </td>

                        {/* AKSI (UBAH ROLE & HAPUS) */}
                        <td className="px-6 py-4 text-center">
                          {!isSelf ? (
                            <div className="flex items-center justify-center gap-3">
                              <select
                                value={userRole}
                                onChange={(e) =>
                                  handleRoleChange(u.id, e.target.value)
                                }
                                className="bg-slate-50 text-slate-700 text-sm font-semibold border border-slate-200 rounded-lg p-2 focus:ring-2 focus:ring-orange-500 outline-none cursor-pointer"
                              >
                                {userRole === "Tanpa Role" && (
                                  <option value="Tanpa Role" disabled>
                                    Pilih role...
                                  </option>
                                )}
                                <option value="Mahasiswa">Mahasiswa</option>
                                <option value="Dosen">Dosen</option>
                                <option value="Petugas">Petugas</option>
                                <option value="Admin">Admin</option>
                              </select>

                              {editButton}

                              <motion.button
                                whileHover={{ scale: 1.1 }}
                                whileTap={{ scale: 0.9 }}
                                onClick={() => handleDeleteUser(u.id, u.name)}
                                className="text-rose-500 hover:text-rose-600 p-2.5 bg-rose-50 hover:bg-rose-100 rounded-lg transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
                                title="Hapus Pengguna"
                              >
                                <Trash2 size={18} />
                              </motion.button>
                            </div>
                          ) : (
                            <div className="flex items-center justify-center gap-3">
                              <span className="text-slate-400 text-sm font-medium italic">
                                Tidak dapat diubah
                              </span>
                              {editButton}
                            </div>
                          )}
                        </td>
                      </motion.tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* MODAL TAMBAH PENGGUNA */}
        <AnimatePresence>
          {isModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                className="bg-white w-full max-w-md rounded-2xl shadow-2xl p-6 relative overflow-hidden max-h-[90vh] overflow-y-auto"
              >
                <div className="absolute top-0 left-0 w-full h-1.5 bg-orange-500"></div>

                <div className="flex justify-between items-center mb-6 mt-2">
                  <h2 className="text-xl font-extrabold text-[#1E293B]">
                    Tambah Pengguna Baru
                  </h2>
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="text-slate-400 hover:text-slate-700 bg-slate-50 hover:bg-slate-100 p-1.5 rounded-lg transition-colors"
                  >
                    <X size={20} />
                  </button>
                </div>

                {modalError && (
                  <motion.div
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="bg-rose-50 text-rose-500 p-3 rounded-lg mb-5 text-sm flex gap-2 items-center border border-rose-100 font-medium"
                  >
                    <AlertCircle size={16} /> {modalError}
                  </motion.div>
                )}

                <form onSubmit={handleAddUser} className="space-y-4">
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-1.5">
                      Nama Lengkap
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) =>
                        setFormData({ ...formData, name: e.target.value })
                      }
                      className="w-full bg-slate-50 text-slate-800 border border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-orange-500 focus:bg-white outline-none transition-all font-medium"
                      placeholder="Nama Lengkap"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-1.5">
                      Alamat Email
                    </label>
                    <input
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) =>
                        setFormData({ ...formData, email: e.target.value })
                      }
                      className="w-full bg-slate-50 text-slate-800 border border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-orange-500 focus:bg-white outline-none transition-all font-medium"
                      placeholder="user@sireva.ac.id"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-1.5">
                      Nomor Identitas (NIM/NIP/NIK)
                    </label>
                    <input
                      type="text"
                      value={formData.identity_number}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          identity_number: e.target.value,
                        })
                      }
                      className="w-full bg-slate-50 text-slate-800 border border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-orange-500 focus:bg-white outline-none transition-all font-medium"
                      placeholder="Ketik nomor identitas disini..."
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="add-phone"
                        className="block text-sm font-bold text-slate-700 mb-1.5"
                      >
                        Nomor Telepon
                      </label>
                      <input
                        id="add-phone"
                        type="tel"
                        value={formData.phone_number}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            phone_number: e.target.value,
                          })
                        }
                        className="w-full bg-slate-50 text-slate-800 border border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-orange-500 focus:bg-white outline-none transition-all font-medium"
                        placeholder="081234567890"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="add-dob"
                        className="block text-sm font-bold text-slate-700 mb-1.5"
                      >
                        Tanggal Lahir
                      </label>
                      <input
                        id="add-dob"
                        type="date"
                        value={formData.birth_date}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            birth_date: e.target.value,
                          })
                        }
                        className="w-full bg-slate-50 text-slate-800 border border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-orange-500 focus:bg-white outline-none transition-all font-medium"
                      />
                    </div>
                  </div>

                  <div>
                    <PasswordField
                      id="add-password"
                      label="Password"
                      required
                      minLength={8}
                      value={formData.password}
                      onChange={(e) =>
                        setFormData({ ...formData, password: e.target.value })
                      }
                      placeholder="Min. 8 karakter"
                    />
                    <p className="mt-1.5 text-xs text-slate-500">
                      Minimal 8 karakter dengan huruf besar, huruf kecil, angka,
                      dan simbol.
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-1.5">
                      Role
                    </label>
                    <select
                      value={formData.role}
                      onChange={(e) =>
                        setFormData({ ...formData, role: e.target.value })
                      }
                      className="w-full bg-slate-50 text-slate-800 border border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-orange-500 focus:bg-white outline-none transition-all cursor-pointer font-medium"
                    >
                      <option value="Mahasiswa">Mahasiswa</option>
                      <option value="Dosen">Dosen</option>
                      <option value="Petugas">Petugas</option>
                      <option value="Admin">Admin</option>
                    </select>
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
                      Simpan Pengguna
                    </motion.button>
                  </div>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* MODAL UBAH DATA PENGGUNA */}
        <AnimatePresence>
          {editTarget && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                role="dialog"
                aria-modal="true"
                aria-labelledby="edit-user-title"
                className="bg-white w-full max-w-md rounded-2xl shadow-2xl p-6 relative overflow-hidden"
              >
                <div className="absolute top-0 left-0 w-full h-1.5 bg-orange-400"></div>

                <div className="flex justify-between items-center mb-2 mt-2">
                  <h2
                    id="edit-user-title"
                    className="text-xl font-extrabold text-slate-800"
                  >
                    Ubah Data Pengguna
                  </h2>
                  <button
                    type="button"
                    onClick={() => setEditTarget(null)}
                    aria-label="Tutup"
                    className="text-slate-500 hover:text-slate-700 bg-slate-50 hover:bg-slate-100 p-1.5 rounded-lg transition-colors"
                  >
                    <X size={20} />
                  </button>
                </div>
                <p className="text-sm text-slate-500 mb-6">
                  Role diubah lewat dropdown di tabel.
                </p>

                {editError && (
                  <div
                    role="alert"
                    className="bg-rose-50 text-rose-700 p-3 rounded-lg mb-5 text-sm flex gap-2 items-center border border-rose-100 font-medium"
                  >
                    <AlertCircle size={16} /> {editError}
                  </div>
                )}

                <form onSubmit={handleEditUser} className="space-y-4">
                  <div>
                    <label
                      htmlFor="edit-name"
                      className="block text-sm font-bold text-slate-700 mb-1.5"
                    >
                      Nama Lengkap
                    </label>
                    <input
                      id="edit-name"
                      type="text"
                      required
                      value={editData.name}
                      onChange={(e) =>
                        setEditData({ ...editData, name: e.target.value })
                      }
                      className="w-full bg-slate-50 text-slate-800 border border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-orange-500 focus:bg-white outline-none transition-all font-medium"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="edit-email"
                      className="block text-sm font-bold text-slate-700 mb-1.5"
                    >
                      Alamat Email
                    </label>
                    <input
                      id="edit-email"
                      type="email"
                      required
                      value={editData.email}
                      onChange={(e) =>
                        setEditData({ ...editData, email: e.target.value })
                      }
                      className="w-full bg-slate-50 text-slate-800 border border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-orange-500 focus:bg-white outline-none transition-all font-medium"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="edit-identity"
                      className="block text-sm font-bold text-slate-700 mb-1.5"
                    >
                      Nomor Identitas (NIM/NIP/NIK)
                    </label>
                    <input
                      id="edit-identity"
                      type="text"
                      value={editData.identity_number}
                      onChange={(e) =>
                        setEditData({
                          ...editData,
                          identity_number: e.target.value,
                        })
                      }
                      className="w-full bg-slate-50 text-slate-800 border border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-orange-500 focus:bg-white outline-none transition-all font-medium"
                      placeholder="Kosongkan jika belum ada"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="edit-phone"
                        className="block text-sm font-bold text-slate-700 mb-1.5"
                      >
                        Nomor Telepon
                      </label>
                      <input
                        id="edit-phone"
                        type="tel"
                        value={editData.phone_number}
                        onChange={(e) =>
                          setEditData({
                            ...editData,
                            phone_number: e.target.value,
                          })
                        }
                        className="w-full bg-slate-50 text-slate-800 border border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-orange-500 focus:bg-white outline-none transition-all font-medium"
                        placeholder="Cth: 081234567890"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="edit-dob"
                        className="block text-sm font-bold text-slate-700 mb-1.5"
                      >
                        Tanggal Lahir
                      </label>
                      <input
                        id="edit-dob"
                        type="date"
                        value={editData.birth_date}
                        onChange={(e) =>
                          setEditData({
                            ...editData,
                            birth_date: e.target.value,
                          })
                        }
                        className="w-full bg-slate-50 text-slate-800 border border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-orange-500 focus:bg-white outline-none transition-all font-medium"
                      />
                    </div>
                  </div>

                  <div className="pt-4 flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => setEditTarget(null)}
                      className="px-5 py-2.5 text-slate-500 font-bold hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors"
                    >
                      Batal
                    </button>
                    <motion.button
                      type="submit"
                      disabled={isSavingEdit}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      className="bg-orange-400 hover:bg-orange-300 disabled:bg-orange-200 disabled:cursor-not-allowed text-slate-800 font-bold px-6 py-2.5 rounded-xl shadow-lg shadow-orange-400/30 transition-colors"
                    >
                      {isSavingEdit ? "Menyimpan..." : "Simpan Perubahan"}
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
