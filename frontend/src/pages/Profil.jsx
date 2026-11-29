import { useState, useContext, useEffect, useId } from 'react';
import { AuthContext } from '../context/context';
import api from '../lib/axios';
import { motion, AnimatePresence } from 'framer-motion';
import { User,ShieldCheck,KeyRound,Phone,Hash, Mail, Lock, Eye, EyeOff, Check, Circle, } from 'lucide-react';

const EMPTY_MSG = { type: "", text: "" };

const ROLE_STYLES = {
  Admin: {
    badge: "bg-rose-50 text-rose-700 border border-rose-100",
    icon: "text-rose-600",
  },
  Petugas: {
    badge: "bg-orange-50 text-orange-700 border border-orange-100",
    icon: "text-orange-600",
  },
  Mahasiswa: {
    badge: "bg-sky-50 text-sky-700 border border-sky-100",
    icon: "text-sky-600",
  },
  Dosen: {
    badge: "bg-emerald-50 text-emerald-700 border border-emerald-100",
    icon: "text-emerald-600",
  },
};
const DEFAULT_ROLE_STYLE = {
  badge: "bg-slate-100 text-slate-600 border border-slate-200",
  icon: "text-slate-500",
};

const ID_LABELS = {
  Mahasiswa: { short: "NIM", long: "NIM (Nomor Induk Mahasiswa)" },
  Dosen: { short: "NIP", long: "NIP (Nomor Induk Pegawai)" },
  Admin: { short: "NIK", long: "NIK (Nomor Induk Karyawan)" },
  Petugas: { short: "NIK", long: "NIK (Nomor Induk Karyawan)" },
};
const DEFAULT_ID_LABEL = { short: "ID", long: "Nomor Identitas" };

const PASSWORD_RULES = [
  { id: "length", label: "Minimal 8 karakter", test: (p) => p.length >= 8 },
  {
    id: "upper",
    label: "Satu huruf besar (A–Z)",
    test: (p) => /\p{Lu}/u.test(p),
  },
  {
    id: "lower",
    label: "Satu huruf kecil (a–z)",
    test: (p) => /\p{Ll}/u.test(p),
  },
  { id: "number", label: "Satu angka (0–9)", test: (p) => /\p{N}/u.test(p) },
  {
    id: "symbol",
    label: "Satu simbol (contoh: ! @ # $)",
    test: (p) => /[\p{P}\p{S}]/u.test(p),
  },
];

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.1 } },
};
const rise = {
  hidden: { opacity: 0, y: 16 },
  show: {
    opacity: 1,
    y: 0,
    transition: { type: "spring", stiffness: 260, damping: 24 },
  },
};

const today = new Date().toISOString().slice(0, 10);

/* ---------- Helper ---------- */

function getErrorMessage(err, fallback) {
  if (!err.response) return "Tidak dapat terhubung ke server. Coba lagi.";
  const data = err.response.data;

  if (data?.errors) {
    const all = Object.values(data.errors).flat();
    if (all.length) return all.join(" ");
  }
  return data?.message || fallback;
}

function useFlash() {
  const [msg, setMsg] = useState(EMPTY_MSG);
  useEffect(() => {
    if (msg.type !== "success") return;
    const timer = setTimeout(() => setMsg(EMPTY_MSG), 4000);
    return () => clearTimeout(timer);
  }, [msg]);
  return [msg, setMsg];
}

/* ---------- Komponen kecil ---------- */

function Field({
  label,
  icon: Icon,
  hint,
  error,
  readOnly = false,
  trailing,
  className = "",
  ...inputProps
}) {
  const id = useId();
  const noteId = `${id}-note`;
  const note = error || hint;

  const tone = readOnly
    ? "bg-slate-100 text-slate-600 border-slate-200"
    : error
      ? "bg-slate-50 text-slate-800 border-rose-400 focus:bg-white"
      : "bg-slate-50 text-slate-800 border-slate-200 focus:bg-white";

  const right =
    trailing ??
    (readOnly ? (
      <Lock size={16} className="text-slate-500" aria-hidden="true" />
    ) : null);

  return (
    <div className={className}>
      <label
        htmlFor={id}
        className="block text-sm font-bold text-slate-700 mb-1.5"
      >
        {label}
      </label>
      <div className="relative">
        {Icon && (
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Icon size={18} className="text-slate-500" aria-hidden="true" />
          </div>
        )}
        <input
          id={id}
          readOnly={readOnly}
          aria-invalid={error ? true : undefined}
          aria-describedby={note ? noteId : undefined}
          className={`w-full border rounded-xl p-3 outline-none transition-all font-medium focus:ring-2 focus:ring-slate-800 ${
            Icon ? "pl-10" : ""
          } ${right ? "pr-11" : ""} ${tone}`}
          {...inputProps}
        />
        {right && (
          <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
            {right}
          </div>
        )}
      </div>
      {note && (
        <p
          id={noteId}
          className={`mt-1.5 text-xs font-medium ${
            error ? "text-rose-700" : "text-slate-500"
          }`}
        >
          {note}
        </p>
      )}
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
          className="text-slate-500 hover:text-slate-700"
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

function FlashMessage({ msg }) {
  return (
    <AnimatePresence>
      {msg.text && (
        <motion.div
          role={msg.type === "error" ? "alert" : "status"}
          initial={{ opacity: 0, height: 0, marginBottom: 0 }}
          animate={{ opacity: 1, height: "auto", marginBottom: 16 }}
          exit={{ opacity: 0, height: 0, marginBottom: 0 }}
          className={`p-3 rounded-xl text-sm overflow-hidden font-medium border ${
            msg.type === "success"
              ? "bg-emerald-50 text-emerald-700 border-emerald-100"
              : "bg-rose-50 text-rose-700 border-rose-100"
          }`}
        >
          {msg.text}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function SubmitButton({
  isLoading,
  disabled,
  loadingText,
  className,
  children,
}) {
  const inactive = disabled || isLoading;
  return (
    <motion.button
      type="submit"
      disabled={inactive}
      whileHover={inactive ? undefined : { scale: 1.02 }}
      whileTap={inactive ? undefined : { scale: 0.98 }}
      className={`inline-flex items-center gap-2 font-bold py-3 px-6 rounded-xl transition-colors disabled:cursor-not-allowed ${className}`}
    >
      {isLoading && (
        <span
          aria-hidden="true"
          className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"
        />
      )}
      {isLoading ? loadingText : children}
    </motion.button>
  );
}

function RuleItem({ ok, label }) {
  return (
    <li
      className={`flex items-center gap-2 text-xs font-medium transition-colors ${
        ok ? "text-emerald-700" : "text-slate-500"
      }`}
    >
      <motion.span
        key={String(ok)}
        initial={{ scale: 0.6 }}
        animate={{ scale: 1 }}
        transition={{ type: "spring", stiffness: 500, damping: 18 }}
        className="inline-flex"
      >
        {ok ? (
          <Check size={14} aria-hidden="true" />
        ) : (
          <Circle size={14} aria-hidden="true" />
        )}
      </motion.span>
      {label}
      <span className="sr-only">
        {ok ? "(terpenuhi)" : "(belum terpenuhi)"}
      </span>
    </li>
  );
}

/* ---------- Halaman ---------- */

export default function Profil() {
  const { user, setUser } = useContext(AuthContext);

  if (!user) {
    return (
      <div
        role="status"
        aria-label="Memuat profil"
        className="max-w-5xl animate-pulse"
      >
        <div className="h-9 w-48 bg-slate-200 rounded-lg mb-3" />
        <div className="h-4 w-72 bg-slate-200 rounded mb-8" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="h-72 bg-slate-200 rounded-2xl" />
          <div className="lg:col-span-2 h-96 bg-slate-200 rounded-2xl" />
        </div>
      </div>
    );
  }

  return <ProfilForm key={user.id} user={user} setUser={setUser} />;
}

function ProfilForm({ user, setUser }) {
  // Info akun. Email & NIM read-only: hanya Administrator yang boleh mengubah.
  const [name, setName] = useState(user.name || "");
  const [birthDate, setBirthDate] = useState(user.birth_date || "");
  const [phoneNumber, setPhoneNumber] = useState(user.phone_number || "");
  const [infoMsg, setInfoMsg] = useFlash();
  const [isSavingInfo, setIsSavingInfo] = useState(false);

  // Password
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passMsg, setPassMsg] = useFlash();
  const [isSavingPass, setIsSavingPass] = useState(false);
  const [shake, setShake] = useState(false);

  const role = user.roles?.[0] || "User";
  const roleStyle = ROLE_STYLES[role] || DEFAULT_ROLE_STYLE;
  const idLabel = ID_LABELS[role] || DEFAULT_ID_LABEL;

  const isDirty =
    name.trim() !== (user.name || "") ||
    birthDate !== (user.birth_date || "") ||
    phoneNumber.trim() !== (user.phone_number || "");

  const ruleResults = PASSWORD_RULES.map((r) => ({
    ...r,
    ok: r.test(newPassword),
  }));
  const allRulesOk = ruleResults.every((r) => r.ok);
  const sameAsCurrent =
    newPassword.length > 0 && newPassword === currentPassword;
  const showMismatch =
    confirmPassword.length > 0 && confirmPassword !== newPassword;
  const canSubmitPassword = currentPassword && allRulesOk && !sameAsCurrent;

  const handleUpdateInfo = async (e) => {
    e.preventDefault();
    if (isSavingInfo) return;
    setInfoMsg(EMPTY_MSG);
    setIsSavingInfo(true);
    try {
      // email & identity_number sengaja tidak dikirim (dikelola Admin).
      // Backend tetap harus menolak/mengabaikan keduanya di endpoint ini.
      const res = await api.put("/profile", {
        name: name.trim(),
        birth_date: birthDate || null,
        phone_number: phoneNumber.trim() || null,
      });
      const saved = res.data.user;
      // setUser dari AuthContext juga menyimpan ke storage yang sama dengan token.
      setUser(saved);
      setName(saved.name || "");
      setBirthDate(saved.birth_date || "");
      setPhoneNumber(saved.phone_number || "");
      setInfoMsg({
        type: "success",
        text: "Informasi profil berhasil disimpan.",
      });
    } catch (err) {
      setInfoMsg({
        type: "error",
        text: getErrorMessage(err, "Gagal menyimpan profil"),
      });
    } finally {
      setIsSavingInfo(false);
    }
  };

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    if (isSavingPass) return;
    setPassMsg(EMPTY_MSG);

    if (newPassword !== confirmPassword) {
      setShake(true);
      return;
    }

    setIsSavingPass(true);
    try {
      await api.put("/profile/password", {
        current_password: currentPassword,
        new_password: newPassword,
        new_password_confirmation: confirmPassword,
      });
      setPassMsg({ type: "success", text: "Password berhasil diubah." });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setPassMsg({
        type: "error",
        text: getErrorMessage(err, "Gagal mengubah password"),
      });
    } finally {
      setIsSavingPass(false);
    }
  };

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="max-w-5xl"
    >
      <motion.div variants={rise} className="mb-8">
        <h1 className="text-3xl font-extrabold text-slate-800 mb-2 tracking-tight">
          Profil Saya
        </h1>
        <p className="text-slate-500">
          Kelola informasi akun dan keamanan Anda.
        </p>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* KARTU IDENTITAS (KIRI) */}
        <motion.div
          variants={rise}
          className="bg-white rounded-2xl border border-slate-200 p-8 flex flex-col items-center justify-center text-center h-fit lg:sticky lg:top-6 shadow-sm"
        >
          <motion.div
            key={user.name}
            initial={{ scale: 0.85 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 300, damping: 15 }}
            className="w-28 h-28 bg-orange-400 rounded-full flex items-center justify-center text-slate-800 text-5xl font-extrabold mb-5 shadow-lg shadow-orange-400/30"
            aria-hidden="true"
          >
            {(user.name || "?").charAt(0).toUpperCase()}
          </motion.div>
          <h2 className="text-2xl font-extrabold text-slate-800 mb-1">
            {user.name}
          </h2>
          <p className="text-slate-500 text-sm mb-4 font-medium break-all">
            {user.email}
          </p>

          <span
            className={`px-5 py-2 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-2 shadow-sm ${roleStyle.badge}`}
          >
            <ShieldCheck
              size={14}
              className={roleStyle.icon}
              aria-hidden="true"
            />
            {role}
          </span>

          {user.identity_number && (
            <p className="mt-4 text-sm text-slate-600 font-medium">
              {idLabel.short}{" "}
              <span className="font-bold text-slate-800">
                {user.identity_number}
              </span>
            </p>
          )}
        </motion.div>

        {/* FORM (KANAN) */}
        <div className="lg:col-span-2 space-y-6">
          {/* FORM INFO */}
          <motion.div
            variants={rise}
            className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm"
          >
            <h3 className="text-lg font-extrabold text-slate-800 mb-5 flex items-center gap-2">
              <User size={20} className="text-orange-500" aria-hidden="true" />{" "}
              Informasi Akun
            </h3>

            <form onSubmit={handleUpdateInfo} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Field
                  label="Nama Lengkap"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
                <Field
                  label="Alamat Email"
                  icon={Mail}
                  type="email"
                  value={user.email || ""}
                  readOnly
                  hint="Hanya dapat diubah oleh Administrator."
                />
              </div>

              <Field
                label={idLabel.long}
                icon={Hash}
                type="text"
                value={user.identity_number || ""}
                placeholder="Belum diisi"
                readOnly
                hint="Hanya dapat diubah oleh Administrator."
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Field
                  label="Nomor Telepon"
                  icon={Phone}
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="08123456789"
                />
                <Field
                  label="Tanggal Lahir"
                  type="date"
                  max={today}
                  value={birthDate}
                  onChange={(e) => setBirthDate(e.target.value)}
                />
              </div>

              <div className="pt-2">
                <FlashMessage msg={infoMsg} />
                <SubmitButton
                  isLoading={isSavingInfo}
                  disabled={!isDirty}
                  loadingText="Menyimpan..."
                  className="bg-orange-400 hover:bg-orange-300 disabled:bg-orange-200 text-slate-800 shadow-lg shadow-orange-400/30"
                >
                  Simpan Perubahan
                </SubmitButton>
              </div>
            </form>
          </motion.div>

          {/* FORM PASSWORD */}
          <motion.div
            variants={rise}
            className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm"
          >
            <h3 className="text-lg font-extrabold text-slate-800 mb-5 flex items-center gap-2">
              <KeyRound
                size={20}
                className="text-slate-800"
                aria-hidden="true"
              />{" "}
              Ubah Password
            </h3>

            <form onSubmit={handleUpdatePassword} className="space-y-4">
              <PasswordField
                label="Password Saat Ini"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <PasswordField
                  label="Password Baru"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  error={
                    sameAsCurrent
                      ? "Password baru tidak boleh sama dengan password saat ini."
                      : undefined
                  }
                  required
                />
                <motion.div
                  animate={shake ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
                  transition={{ duration: 0.35 }}
                  onAnimationComplete={() => setShake(false)}
                >
                  <PasswordField
                    label="Konfirmasi Password Baru"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    error={
                      showMismatch
                        ? "Konfirmasi password tidak cocok."
                        : undefined
                    }
                    required
                  />
                </motion.div>
              </div>

              <ul
                aria-label="Persyaratan password"
                className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5"
              >
                {ruleResults.map((r) => (
                  <RuleItem key={r.id} ok={r.ok} label={r.label} />
                ))}
              </ul>

              <div className="pt-2">
                <FlashMessage msg={passMsg} />
                <SubmitButton
                  isLoading={isSavingPass}
                  disabled={!canSubmitPassword}
                  loadingText="Menyimpan..."
                  className="bg-slate-800 hover:bg-slate-700 disabled:bg-slate-300 text-white shadow-lg"
                >
                  Ubah Password
                </SubmitButton>
              </div>
            </form>
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
}
