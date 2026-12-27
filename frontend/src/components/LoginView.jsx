import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Mail,
  Lock,
  User as UserIcon,
  LogIn,
  Zap,
  Eye,
  EyeOff,
  ArrowRight
} from "lucide-react";
import { useAuthStore } from "../store/authStore.js";
import { ChatsuleIcon } from "./ChatsuleLogo.jsx";

import { ANIMAL_AVATAR_URLS } from "../utils/avatar.js";

const AVATAR_PRESETS = ANIMAL_AVATAR_URLS;

const DEMO_ACCOUNTS = [
  {
    id: "usr-1",
    name: "Ada Lovelace",
    email: "ada@example.com",
    password: "password123",
    avatar: "/avatars/fox.webp"
  },
  {
    id: "usr-2",
    name: "Alan Turing",
    email: "alan@example.com",
    password: "password123",
    avatar: "/avatars/tiger.webp"
  },
  {
    id: "usr-3",
    name: "Grace Hopper",
    email: "grace@example.com",
    password: "password123",
    avatar: "/avatars/panda.webp"
  }
];

export default function LoginView() {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [selectedAvatar, setSelectedAvatar] = useState(AVATAR_PRESETS[0]);
  const [errorLocal, setErrorLocal] = useState(null);
  const [loggingInAccount, setLoggingInAccount] = useState(null);

  const { login, register, error, isLoading } = useAuthStore();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorLocal(null);

    if (isRegister) {
      if (!name.trim()) {
        setErrorLocal("Please enter your full name.");
        return;
      }
      const success = await register(name, email, password, selectedAvatar);
      if (!success) {
        setErrorLocal(error || "Registration failed.");
      }
    } else {
      const success = await login(email, password);
      if (!success) {
        setErrorLocal(error || "Invalid credentials.");
      }
    }
  };

  const handleQuickLogin = async (account) => {
    setErrorLocal(null);
    if (isRegister) {
      setIsRegister(false);
    }
    setEmail(account.email);
    setPassword(account.password);
    setLoggingInAccount(account.id);
    const success = await login(account.email, account.password);
    setLoggingInAccount(null);
    if (!success) {
      setErrorLocal(error || "Could not log into demo account.");
    }
  };

  const handleAutofill = (account) => {
    setErrorLocal(null);
    if (isRegister) {
      setIsRegister(false);
    }
    setEmail(account.email);
    setPassword(account.password);
  };

  return (
    <div className="h-full w-full overflow-y-auto overscroll-contain flex flex-col items-center p-3 sm:p-6 lg:p-8 bg-gradient-to-br from-slate-100 via-indigo-50/75 to-blue-100/75 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950 selection:bg-indigo-500/20 selection:text-indigo-800 relative py-5 sm:py-8">
      {/* Background ambient decorative glows */}
      <div className="fixed top-1/4 left-1/4 w-96 h-96 bg-blue-500/20 rounded-full blur-[120px] pointer-events-none" />
      <div className="fixed bottom-1/4 right-1/4 w-96 h-96 bg-indigo-500/20 rounded-full blur-[120px] pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="w-full max-w-2xl my-auto shrink-0 glass-surface border border-slate-200/80 dark:border-white/10 rounded-3xl shadow-2xl shadow-slate-900/10 dark:shadow-black/40 backdrop-blur-2xl relative overflow-hidden"
      >
        <div className="p-4 sm:p-8">
          {/* Header */}
          <div className="flex items-center gap-3.5 mb-6">
            <ChatsuleIcon className="h-12 w-12 shrink-0 drop-shadow-lg shadow-indigo-500/30" />
            <div>
              <h1 className="text-2xl sm:text-[26px] leading-tight font-extrabold tracking-tight text-[#17123b] dark:text-white font-sans">
                {isRegister ? "Create Your Account" : "chatsule"}
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                {isRegister
                  ? "Join chatsule — Say it now. Open it later."
                  : "Say it now. Open it later."}
              </p>
            </div>
          </div>

          {/* Mode Switcher Tabs */}
          <div className="flex p-1.5 bg-slate-200/70 dark:bg-slate-800/60 border border-slate-200/90 dark:border-white/10 rounded-2xl mb-6 backdrop-blur-md">
            <button
              type="button"
              onClick={() => {
                setIsRegister(false);
                setErrorLocal(null);
              }}
              className={`flex-1 py-2 text-xs sm:text-sm font-semibold rounded-xl transition-all duration-200 btn-spring cursor-pointer ${
                !isRegister
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm border border-slate-200/80 dark:border-white/10"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setIsRegister(true);
                setErrorLocal(null);
              }}
              className={`flex-1 py-2 text-xs sm:text-sm font-semibold rounded-xl transition-all duration-200 btn-spring cursor-pointer ${
                isRegister
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm border border-slate-200/80 dark:border-white/10"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              }`}
            >
              Create Account
            </button>
          </div>

          {(errorLocal || error) && (
            <div className="bg-rose-500/10 border border-rose-500/20 text-rose-700 dark:text-rose-300 text-xs sm:text-sm p-3.5 rounded-2xl mb-5 font-medium flex items-center justify-between backdrop-blur-md">
              <span>{errorLocal || error}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <AnimatePresence mode="wait">
              {isRegister && (
                <motion.div
                  key="register-fields"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-4 overflow-hidden"
                >
                  <div>
                    <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 tracking-wider uppercase mb-1.5">
                      Full Name
                    </label>
                    <div className="relative">
                      <UserIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500 dark:text-slate-400 z-10 pointer-events-none" />
                      <input
                        type="text"
                        required={isRegister}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Ada Lovelace"
                        className="w-full glass-input rounded-xl py-2.5 pl-10 pr-4 text-sm text-slate-900 dark:text-white placeholder-slate-400 outline-none transition"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 tracking-wider uppercase mb-2">
                      Choose Avatar
                    </label>
                    <div className="grid grid-cols-5 sm:grid-cols-6 gap-2">
                      {AVATAR_PRESETS.map((url, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setSelectedAvatar(url)}
                          className={`relative aspect-square rounded-full overflow-hidden border-2 transition btn-spring cursor-pointer ${
                            selectedAvatar === url
                              ? "border-indigo-600 scale-105 ring-2 ring-indigo-500/30 shadow-md shadow-indigo-500/20"
                              : "border-slate-200 dark:border-white/10 bg-slate-100/70 dark:bg-slate-800/60 hover:border-indigo-400"
                          }`}
                        >
                          <img
                            src={url}
                            alt={`preset-${idx}`}
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 tracking-wider uppercase">
                  Email Address
                </label>
              </div>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500 dark:text-slate-400 z-10 pointer-events-none" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full glass-input rounded-xl py-2.5 pl-10 pr-4 text-sm text-slate-900 dark:text-white placeholder-slate-400 outline-none transition"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 tracking-wider uppercase">
                  Password
                </label>
                {!isRegister && (
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Demo password: <code className="text-indigo-600 dark:text-indigo-400 font-semibold">password123</code>
                  </span>
                )}
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500 dark:text-slate-400 z-10 pointer-events-none" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full glass-input rounded-xl py-2.5 pl-10 pr-10 text-sm text-slate-900 dark:text-white placeholder-slate-400 outline-none transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-1 btn-spring z-10 cursor-pointer"
                  title={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Sign In / Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full btn-cobalt btn-spring text-white font-bold text-sm rounded-xl py-3.5 flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/25 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition duration-150 mt-6"
            >
              {isLoading && !loggingInAccount ? (
                <div className="h-5 w-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <LogIn className="h-4 w-4" />
                  {isRegister ? "Create Account" : "Sign In"}
                </>
              )}
            </button>

            {/* DEMO ACCOUNTS DIRECTLY BELOW SIGN IN BUTTON */}
            <div className="mt-6 pt-5 border-t border-slate-200/80 dark:border-white/10">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  Demo Accounts (3)
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-700 dark:text-indigo-400 bg-indigo-50/90 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-500/20 px-2.5 py-0.5 rounded-full shadow-xs">
                  1-Click Sign In
                </span>
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-400 mb-3">
                Select an account below to sign in instantly or autofill credentials:
              </p>

              {/* Demo Account Cards - Horizontal Layout */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {DEMO_ACCOUNTS.map((account) => {
                  const isCurrentLoggingIn = loggingInAccount === account.id;
                  const isSelected = email.toLowerCase() === account.email.toLowerCase();

                  return (
                    <div
                      key={account.id}
                      className={`group relative rounded-2xl p-3.5 transition-all duration-200 spring-tactile flex flex-col items-center text-center justify-between gap-2.5 backdrop-blur-md border ${
                        isSelected
                          ? "border-indigo-500 ring-2 ring-indigo-500/20 bg-gradient-to-br from-blue-600/10 via-indigo-600/15 to-indigo-600/10 shadow-md"
                          : "bg-white/75 dark:bg-slate-900/50 border-slate-200/90 dark:border-white/10 shadow-sm hover:border-indigo-400 hover:bg-white/95 dark:hover:bg-slate-800/60"
                      }`}
                    >
                      {/* Top right quick autofill button */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleAutofill(account);
                        }}
                        title="Autofill in form"
                        className="absolute top-2 right-2 p-1 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-700/60 rounded-lg transition cursor-pointer btn-spring"
                      >
                        <ArrowRight className="h-3 w-3" />
                      </button>

                      {/* Avatar & Profile */}
                      <button
                        type="button"
                        onClick={() => handleQuickLogin(account)}
                        disabled={isLoading}
                        title="Click to sign in instantly"
                        className="w-full flex flex-col items-center cursor-pointer outline-none pt-1"
                      >
                        <div className="relative mb-2 shrink-0">
                          <img
                            src={account.avatar}
                            alt={account.name}
                            className="h-11 w-11 rounded-full object-cover border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-slate-800 shadow-sm"
                            referrerPolicy="no-referrer"
                          />
                          <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900" />
                        </div>

                        <div className="w-full px-1">
                          <div className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 truncate group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition">
                            {account.name}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono truncate mt-0.5">
                            {account.email}
                          </div>
                        </div>
                      </button>

                      {/* Sign In Button */}
                      <button
                        type="button"
                        onClick={() => handleQuickLogin(account)}
                        disabled={isLoading}
                        className={`w-full py-1.5 px-2 text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer btn-spring ${
                          isSelected
                            ? "btn-cobalt text-white shadow-sm shadow-indigo-600/30"
                            : "bg-slate-100/90 dark:bg-slate-800/70 hover:bg-gradient-to-r hover:from-blue-600 hover:to-indigo-600 hover:text-white text-slate-700 dark:text-slate-300 border border-slate-200/90 dark:border-white/10 hover:border-transparent shadow-xs"
                        } disabled:opacity-50`}
                      >
                        {isCurrentLoggingIn ? (
                          <div className="h-3.5 w-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <>
                            <Zap className="h-3 w-3" />
                            <span>Sign In</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </form>

          {/* Footer toggle */}
          <div className="mt-6 pt-4 border-t border-slate-200/80 dark:border-white/10 flex items-center justify-center text-xs text-slate-600 dark:text-slate-400 gap-1.5">
            <span>{isRegister ? "Already have an account?" : "Need an account?"}</span>
            <button
              type="button"
              onClick={() => {
                setIsRegister(!isRegister);
                setErrorLocal(null);
              }}
              className="text-indigo-600 dark:text-indigo-400 font-bold hover:underline outline-none cursor-pointer btn-spring"
            >
              {isRegister ? "Sign In" : "Register here"}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
