'use client';
import { useState } from "react";
import { useLoginUserMutation } from "@/lib/ApiSlice";
import { useTranslation } from "react-i18next";
import Cookies from "js-cookie";
import { getAuthCookieOptions, getRefreshCookieOptions } from "@/lib/cookieOptions";
import { HidePassword, LomexAILogo, ShowPassword } from "@/Icons/Icons";
import GuestRoute from "@/components/auth/GuestRoute";
import { showError, showSuccess, errorFromAPI } from "@/lib/toast";

export default function LomexAILogin() {
  const { t } = useTranslation();
  const [loginUser, { isLoading }] = useLoginUserMutation();
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [tenant, setTenant] = useState("default");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) {
      showError('EMAIL_REQUIRED');
      return;
    }

    if (!password.trim()) {
      showError('PASSWORD_REQUIRED');
      return;
    }

    try {
      const data = await loginUser({
        email,
        password,
        tenant_slug: tenant,
      }).unwrap();

      console.log("Login success:", data);
      Cookies.set("access_token", data.access_token, getAuthCookieOptions());
      Cookies.set("refresh_token", data.refresh_token, getRefreshCookieOptions());

      // Store admin status if provided
      if (data.admin !== undefined) {
        Cookies.set("is_admin", data.admin ? "true" : "false", getAuthCookieOptions());
      }
      
      showSuccess('LOGIN_SUCCESS');
      window.location.href = "/chat";
    } catch (err) {
      console.error("Login failed:", err);
      errorFromAPI(err, 'LOGIN_FAILED');
    }
  };

  return (
    <GuestRoute>
      <div className="min-h-screen bg-white dark:bg-zinc-900 flex items-center justify-center">
      <div className="flex w-full items-center justify-center">
        <div className="w-full max-w-md space-y-8 px-4">

          {/* Logo + Heading */}
            <div className="text-center">
              <div className="flex justify-center mb-6"><div className="flex items-center gap-2.5 min-w-0">
                <LomexAILogo />
                <span className="font-bold text-xl tracking-tight text-zinc-900 dark:text-zinc-100 whitespace-nowrap">
                  LomexAI
                </span>
              </div></div>
              <h2 className="mt-6 text-3xl font-bold text-black dark:text-white">{t('welcome_back')}</h2>
              <p className="text-gray-500 dark:text-zinc-400 mt-2 text-sm">{t('please_Sign_in')}</p>
            </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="mt-8 space-y-6">
            <div className="space-y-4">
              <div>
                <select
                  value={tenant}
                  onChange={(e) => setTenant(e.target.value)}
                  className="w-full rounded-md border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-gray-900 dark:text-zinc-100"
                >
                  <option value="lomex-ai">{t('default')}</option>
                </select>
              </div>

              {/* Email */}
              <div>
                <label className="sr-only" htmlFor="email">{t('email_address')}</label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  autoComplete="email"
                  required
                  placeholder={t('email_address')}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-md border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-gray-900 dark:text-zinc-100 placeholder-gray-400 dark:placeholder-zinc-500 shadow-sm outline-none transition focus:border-gray-400 dark:focus:border-zinc-600 focus:ring-2 focus:ring-gray-200 dark:focus:ring-zinc-700"
                />
              </div>

              <div>
                <label className="sr-only" htmlFor="password">{t('password')}</label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    id="password"
                    name="password"
                    autoComplete="current-password"
                    required
                    placeholder={t('password')}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-md border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 pr-10 text-sm text-gray-900 dark:text-zinc-100 placeholder-gray-400 dark:placeholder-zinc-500 shadow-sm outline-none transition focus:border-gray-400 dark:focus:border-zinc-600 focus:ring-2 focus:ring-gray-200 dark:focus:ring-zinc-700"
                  />
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-0 top-0 h-full w-10 flex items-center justify-center text-gray-400 dark:text-zinc-500 hover:text-gray-600 dark:hover:text-zinc-300 transition"
                  >
                    {showPassword ? (
                      <HidePassword/>
                    ) : (
                     <ShowPassword/>
                    )}
                  </button>
                </div>
              </div>

              {/* Forgot password */}
              <div className="text-right">
                <a href="/forgot-password" className="text-sm underline text-gray-700 dark:text-zinc-400 hover:text-black dark:hover:text-white transition">
                  {t('forgot_password')}?
                </a>
              </div>
            </div>

            {/* Submit */}
            <div>
              <button
                disabled={isLoading}
                type="submit"
                className="w-full rounded-md bg-black dark:bg-white px-4 py-2 text-sm font-medium text-white dark:text-black transition hover:bg-gray-900 dark:hover:bg-gray-200 active:bg-gray-800 dark:active:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-400 dark:focus:ring-zinc-500"
              >
                {isLoading ? t('signing_in') + "..." : t('sign_in')}
              </button>
            </div>
            <p className="text-center text-sm text-gray-500 dark:text-zinc-400">
              {t('no_account') || "Don't have an account?"}{" "}
              <a href="/register" className="underline text-gray-800 dark:text-zinc-300 hover:text-black dark:hover:text-white transition">
                {t('create_account')}
              </a>
            </p>
          </form>

        </div>
      </div>
    </div>
    </GuestRoute>
  );
}