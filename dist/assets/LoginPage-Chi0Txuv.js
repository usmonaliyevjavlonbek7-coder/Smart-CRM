var e=`import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, Cloud, Eye, EyeOff, Lock, MapPin, ShieldCheck, User } from 'lucide-react';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';
import { BrandLogo } from '../components/ui/BrandLogo';

export const LoginPage: React.FC = () => {
  const { login, loginWithGoogle, db } = useData();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [googleLoading, setGoogleLoading] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const handleGoogleLogin = async () => {
    setError('');
    setGoogleLoading(true);
    try {
      const res = await loginWithGoogle();
      if (!res.ok) {
        setError(res.error);
        showToast('error', 'Google bilan kirishda xatolik', res.error);
        return;
      }
      showToast('success', 'Bulut tizimiga xush kelibsiz!', \`\${res.session.fullName} sifatida kirdingiz.\`);
      navigate(res.session.role === 'admin' ? '/admin' : '/teacher', { replace: true });
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!username.trim()) {
      setError('Foydalanuvchi nomini kiriting.');
      return;
    }
    if (!password) {
      setError('Parolni kiriting.');
      return;
    }

    const res = login(username, password, rememberMe);
    if (!res.ok) {
      setError(res.error);
      showToast('error', 'Kirishda xatolik', res.error);
      return;
    }

    showToast('success', 'Xush kelibsiz!', \`\${res.session.fullName} sifatida tizimga kirdingiz.\`);
    navigate(res.session.role === 'admin' ? '/admin' : '/teacher', { replace: true });
  };

  const fillDemo = (u: string, p: string) => {
    setUsername(u);
    setPassword(p);
    setError('');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Left: Login Form Column */}
      <div className="flex-1 flex flex-col justify-between px-5 sm:px-10 lg:px-16 py-8 lg:py-12 bg-white">
        <div className="flex items-center justify-between">
          <BrandLogo variant="dark" />
          <span className="text-xs font-medium text-slate-500 flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-blue-600" />
            Farg'ona, O'zbekiston
          </span>
        </div>

        <div className="w-full max-w-md mx-auto my-8 lg:my-auto">
          <div className="mb-6">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Tizimga xush kelibsiz
            </h1>
            <p className="mt-2 text-sm text-slate-500 leading-relaxed">
              {db.settings.centerName} boshqaruv va davomat platformasiga kirish uchun Google hisobingiz yoki mahalliy hisob ma'lumotlaringizdan foydalaning.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Primary Firebase Google Cloud Auth */}
          <div className="mb-5">
            <button
              type="button"
              disabled={googleLoading}
              onClick={handleGoogleLogin}
              className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-white hover:bg-slate-50 border-2 border-slate-200 hover:border-blue-500 text-slate-800 text-sm font-semibold shadow-sm flex items-center justify-center gap-3 transition-colors cursor-pointer disabled:opacity-60"
            >
              <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              <span>
                {googleLoading ? 'Ulanmoqda...' : 'Google bilan kirish (Firebase Bulut)'}
              </span>
            </button>
            <p className="mt-2 text-[11px] text-slate-500 flex items-center justify-center gap-1.5">
              <Cloud className="w-3.5 h-3.5 text-blue-600" />
              Barcha qurilmalarda real vaqtda sinxronizatsiya
            </p>
          </div>

          <div className="relative my-5">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-white px-3 text-slate-400 font-medium">
                yoki mahalliy demo hisob orqali
              </span>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="login-username"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Foydalanuvchi nomi (Login)
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Masalan: usmonaliyev"
                  className="w-full min-h-[46px] pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 focus:outline-none transition-colors"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Parol
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Parolingizni kiriting"
                  className="w-full min-h-[46px] pl-10 pr-11 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 focus:outline-none transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Parolni yashirish' : "Parolni ko'rsatish"}
                  className="absolute right-2 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-0.5">
              <label className="inline-flex items-center gap-2 cursor-pointer select-none min-h-[36px]">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-xs sm:text-sm text-slate-600">Meni eslab qol</span>
              </label>
              <span className="text-xs text-slate-400">Himoyalangan kirish</span>
            </div>

            <button
              type="submit"
              className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#0B1A33] hover:bg-blue-700 text-white text-sm font-semibold shadow-sm transition-colors cursor-pointer"
            >
              Tizimga kirish
            </button>
          </form>

          {/* Quick Demo Access Helper */}
          <div className="mt-6 pt-5 border-t border-slate-100">
            <p className="text-xs font-semibold text-slate-500 mb-3 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-blue-600" />
              Mahalliy demo hisoblar (tezkor to'ldirish)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => fillDemo('usmonaliyev', 'javlonbek')}
                className="text-left p-3 rounded-xl border border-slate-200 hover:border-blue-400 hover:bg-blue-50/40 transition-colors cursor-pointer"
              >
                <p className="text-xs font-bold text-slate-900">Administrator</p>
                <p className="text-[11px] text-slate-500 font-mono-tabular mt-0.5">
                  usmonaliyev / javlonbek
                </p>
              </button>
              <button
                type="button"
                onClick={() => fillDemo('ustoz', 'smartmiz123')}
                className="text-left p-3 rounded-xl border border-slate-200 hover:border-blue-400 hover:bg-blue-50/40 transition-colors cursor-pointer"
              >
                <p className="text-xs font-bold text-slate-900">O'qituvchi (Javlonbek)</p>
                <p className="text-[11px] text-slate-500 font-mono-tabular mt-0.5">
                  ustoz / smartmiz123
                </p>
              </button>
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-400 text-center lg:text-left">
          © {new Date().getFullYear()} SmartMiz Education Center · Barcha huquqlar himoyalangan
        </p>
      </div>

      {/* Right: Architectural Studio Visual (Desktop) */}
      <div className="hidden lg:block lg:w-[48%] xl:w-[50%] relative bg-[#0B1A33] overflow-hidden">
        {!imgFailed ? (
          <img
            src="/src/assets/images/login_studio_hero_1796228900712.jpg"
            alt="SmartMiz Education Center o'quv studiyasi"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-[#0B1A33] via-slate-900 to-blue-950" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B1A33]/95 via-[#0B1A33]/40 to-transparent" />

        <div className="absolute bottom-10 left-10 right-10 text-white">
          <p className="text-xs font-medium text-blue-300 tracking-wide">
            SmartMiz Education Center · Farg'ona
          </p>
          <h2 className="mt-2 text-2xl xl:text-3xl font-bold leading-snug text-balance">
            O'qituvchilar, guruhlar va davomat nazorati bitta yagona platformada
          </h2>
          <p className="mt-3 text-sm text-slate-300 max-w-lg leading-relaxed">
            Real vaqtda dars jadvallari, tezkor mobil davomat belgilash va chuqurlashtirilgan tahliliy hisobotlar.
          </p>
        </div>
      </div>
    </div>
  );
};
`;export{e as default};