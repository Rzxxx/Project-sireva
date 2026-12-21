import { useState, useContext, useEffect } from "react";
import { AuthContext } from "../context/context";
import { useNavigate } from "react-router-dom";
import { motion, MotionConfig, AnimatePresence } from "framer-motion";
import { Mail, Lock, Eye, EyeOff, AlertCircle } from "lucide-react";
import studentIcon from "../assets/student-icon.avif";

const inputBase =
  "w-full bg-gray-50 text-gray-900 border border-gray-200 rounded-xl py-3.5 pl-12 focus:outline-none focus:ring-2 focus:ring-slate-800 focus:bg-white transition-all font-medium";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const { login } = useContext(AuthContext);
  const navigate = useNavigate();

  useEffect(() => {
    if (!error) return;
    const timer = setTimeout(() => setError(""), 4000);
    return () => clearTimeout(timer);
  }, [error]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      const result = await login(email, password, remember);
      if (result.success) {
        navigate("/dashboard", { replace: true });
      } else {
        setError(result.message);
      }
    } catch {
      setError("Tidak dapat terhubung ke server. Coba lagi.");
    } finally {
      setIsLoading(false);
    }
  };

  const formVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.15 },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300 } },
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="bg-white rounded-[2rem] shadow-2xl flex flex-col md:flex-row w-full max-w-5xl overflow-hidden min-h-[650px] border border-gray-100"
        >
          {/* PANEL BRANDING (Campus Daylight) */}
          <div className="hidden md:flex md:w-1/2 bg-slate-800 relative flex-col justify-between p-12 overflow-hidden">
            <div
              className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none"
              aria-hidden="true"
            >
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="w-full h-full text-orange-400"
              >
                <path d="M0 100 C 20 0 50 0 100 100 Z" fill="currentColor" />
              </svg>
            </div>

            <div className="relative z-10 flex items-center gap-3">
              <img src="/sireva-logo-light.svg" alt="" className="w-11 h-11" />
              <span className="text-white font-bold text-2xl tracking-wide">
                SIREVA
              </span>
            </div>

            <div className="relative z-10 text-white mt-12">
              <h2 className="text-4xl font-extrabold mb-6 leading-tight tracking-tight">
                Sistem Reservasi
                <br />
                Fasilitas Kampus
              </h2>
              <div className="bg-orange-50/10 p-4 rounded-xl border-l-4 border-orange-400">
                <p className="text-orange-50 text-lg font-bold leading-relaxed">
                  Reservasi fasilitas kampus secara real-time dalam satu sistem
                  terpadu.
                </p>
              </div>
            </div>

            <div className="relative z-10 mt-auto pt-10">
              <motion.img
                src={studentIcon}
                alt=""
                className="w-full max-w-sm mx-auto drop-shadow-2xl"
                animate={{ y: [0, -15, 0] }}
                transition={{
                  duration: 4,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
              />
            </div>
          </div>

          {/* FORM LOGIN */}
          <div className="w-full md:w-1/2 p-8 md:p-16 flex flex-col justify-center relative">
            <div className="md:hidden flex justify-center items-center gap-2 mb-8">
              <img
                src="/sireva-logo-light.svg"
                alt=""
                className="w-8 h-8 object-contain"
              />
              <span className="text-slate-800 font-bold text-xl">SIREVA</span>
            </div>

            <div className="mb-10 text-center md:text-left">
              <h1 className="text-3xl font-extrabold text-slate-800 mb-2 tracking-tight">
                Selamat Datang!
              </h1>
              <p className="text-gray-500 text-sm font-medium">
                Silakan masuk dengan akun SIREVA Anda.
              </p>
            </div>

            <AnimatePresence>
              {error && (
                <motion.div
                  role="alert"
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2 }}
                  className="bg-rose-50 text-rose-700 p-3.5 rounded-xl mb-6 text-sm font-medium flex items-center gap-2.5 border border-rose-200/80"
                >
                  <AlertCircle
                    size={18}
                    className="text-rose-600 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{error}</span>
                </motion.div>
              )}
            </AnimatePresence>

            <motion.form
              onSubmit={handleSubmit}
              className="space-y-6"
              variants={formVariants}
              initial="hidden"
              animate="show"
            >
              <motion.div variants={itemVariants}>
                <label
                  htmlFor="email"
                  className="block text-gray-700 text-sm font-bold mb-2"
                >
                  Alamat Email
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Mail
                      size={20}
                      className="text-gray-400"
                      aria-hidden="true"
                    />
                  </div>
                  <input
                    id="email"
                    type="email"
                    autoComplete="username"
                    value={email}
                    onChange={(e) => {
                      if (error) setError("");
                      setEmail(e.target.value);
                    }}
                    className={`${inputBase} pr-4`}
                    placeholder="user@sireva.ac.id"
                    required
                  />
                </div>
              </motion.div>

              <motion.div variants={itemVariants}>
                <label
                  htmlFor="password"
                  className="block text-gray-700 text-sm font-bold mb-2"
                >
                  Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Lock
                      size={20}
                      className="text-gray-400"
                      aria-hidden="true"
                    />
                  </div>
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => {
                      if (error) setError("");
                      setPassword(e.target.value);
                    }}
                    className={`${inputBase} pr-12`}
                    placeholder="Masukkan password Anda"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={
                      showPassword
                        ? "Sembunyikan password"
                        : "Tampilkan password"
                    }
                    className="absolute inset-y-0 right-0 pr-4 flex items-center text-gray-500 hover:text-gray-700"
                  >
                    {showPassword ? (
                      <EyeOff size={20} aria-hidden="true" />
                    ) : (
                      <Eye size={20} aria-hidden="true" />
                    )}
                  </button>
                </div>
              </motion.div>

              <motion.div
                variants={itemVariants}
                className="flex items-center gap-2"
              >
                <input
                  type="checkbox"
                  id="remember"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="w-4 h-4 text-orange-400 bg-gray-100 border-gray-300 rounded focus:ring-orange-400"
                />
                <label
                  htmlFor="remember"
                  className="text-sm text-gray-600 font-medium"
                >
                  Ingat saya untuk 30 hari
                </label>
              </motion.div>

              <motion.div variants={itemVariants}>
                <motion.button
                  type="submit"
                  disabled={isLoading}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="w-full bg-orange-400 hover:bg-orange-300 disabled:bg-orange-200 disabled:cursor-not-allowed text-slate-800 font-bold py-3.5 rounded-xl transition-all shadow-lg shadow-orange-400/30 flex justify-center items-center"
                >
                  {isLoading ? (
                    <div
                      role="status"
                      aria-label="Memproses"
                      className="w-5 h-5 border-2 border-slate-800 border-t-transparent rounded-full animate-spin"
                    />
                  ) : (
                    "Masuk"
                  )}
                </motion.button>
              </motion.div>
            </motion.form>

            <p className="text-center text-sm text-gray-500 mt-10 font-medium">
              Lupa password?{" "}
              <span className="text-slate-800 font-bold">
                Hubungi Admin IT Kampus
              </span>
            </p>

            <footer className="md:absolute md:bottom-6 left-0 right-0 mt-8 md:mt-0 text-center">
              <p className="text-xs sm:text-sm text-gray-500 font-medium">
                © 2026 SIREVA. Hak cipta dilindungi.
              </p>
            </footer>
          </div>
        </motion.div>
      </div>
    </MotionConfig>
  );
}
