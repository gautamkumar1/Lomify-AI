'use client';
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {LomexLogo } from "@/Icons/Icons";
import GuestRoute from "@/components/auth/GuestRoute";
import { ArrowLeft } from "lucide-react";

export default function ForgotPassword() {
  const { t } = useTranslation();
  const [email, setEmail] = useState("");
  const [tenant, setTenant] = useState("default");
  return (
    <GuestRoute>
    <div className="min-h-screen bg-white dark:bg-zinc-900 flex items-center justify-center">
      <div className="flex w-full items-center justify-center">
        <ArrowLeft
          className="absolute top-4 left-4 cursor-pointer text-gray-500 dark:text-zinc-400 hover:text-gray-700 dark:hover:text-zinc-300 transition-colors"
          size={24}
          onClick={() => window.history.back()}
        />
        <div className="w-full max-w-md space-y-8 px-4">
          <div className="text-center">
            <div className="flex justify-center mb-6"><LomexLogo/></div>
            <h2 className="mt-6 text-3xl font-bold text-black dark:text-white">{t('forgot_pass')}</h2>
            <p className="text-gray-500 dark:text-zinc-400 mt-2 text-sm">{t('reset_password_description')}</p>
          </div>

          {/* Form */}
          <form className="mt-8 space-y-6">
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

              <div>
  <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-1">
    {t('email_address')}
  </label>                <input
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
            </div>
            <div>
              <button
                type="submit"
                className="w-full rounded-md bg-black dark:bg-white px-4 py-2 text-sm font-medium text-white dark:text-black transition hover:bg-gray-900 dark:hover:bg-gray-200 active:bg-gray-800 dark:active:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-400 dark:focus:ring-zinc-500"
              >
                {t('reset_password')}
              </button>
            </div>
          </form>

        </div>
      </div>
    </div>
    </GuestRoute>
  );
}