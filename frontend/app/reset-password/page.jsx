'use client';

import { Suspense, useState, useMemo } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useTranslation } from "react-i18next";
import { LomexAILogo } from "@/Icons/Icons";
import GuestRoute from "@/components/auth/GuestRoute";
import { ArrowLeft } from "lucide-react";
import { usePostResetPasswordMutation } from "@/lib/ApiSlice";
import { errorFromAPI } from "@/lib/toast";

function ResetPasswordContent() {
  const { t } = useTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = useMemo(() => searchParams.get("token") || "", [searchParams]);

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [postResetPassword, { isLoading }] = usePostResetPasswordMutation();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!token) return;
    if (password !== confirmPassword) {
      errorFromAPI({ data: { detail: t("passwords_no_match") } }, "LOGIN_FAILED");
      return;
    }
    if (password.length < 8) {
      errorFromAPI({ data: { detail: t("password_min_length") } }, "LOGIN_FAILED");
      return;
    }
    try {
      await postResetPassword({
        token,
        password,
        confirm_password: confirmPassword,
      }).unwrap();
      router.push("/auth?notice=password_updated");
    } catch (err) {
      errorFromAPI(err, "LOGIN_FAILED");
    }
  };

  return (
    <GuestRoute>
      <div className="min-h-screen bg-white dark:bg-zinc-900 flex items-center justify-center">
        <div className="flex w-full items-center justify-center">
          <Link
            href="/auth"
            className="absolute top-4 left-4 text-gray-500 dark:text-zinc-400 hover:text-gray-700 dark:hover:text-zinc-300 transition-colors"
            aria-label={t("back_to_sign_in")}
          >
            <ArrowLeft size={24} />
          </Link>
          <div className="w-full max-w-md space-y-8 px-4">
            <div className="text-center">
              <div className="flex justify-center mb-6">
                <LomexAILogo size={40} />
              </div>
              <h2 className="mt-6 text-3xl font-bold text-black dark:text-white">
                {t("reset_password_page_title")}
              </h2>
              <p className="text-gray-500 dark:text-zinc-400 mt-2 text-sm">
                {t("reset_password_page_subtitle")}
              </p>
              {!token ? (
                <p className="mt-4 text-sm text-amber-700 dark:text-amber-400">
                  {t("reset_token_invalid")}
                </p>
              ) : (
                <form className="mt-8 space-y-6 text-left" onSubmit={handleSubmit}>
                  <div className="space-y-4">
                    <div>
                      <label
                        htmlFor="password"
                        className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-1"
                      >
                        {t("password")}
                      </label>
                      <input
                        id="password"
                        name="password"
                        type="password"
                        autoComplete="new-password"
                        required
                        minLength={8}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full rounded-md border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-gray-900 dark:text-zinc-100"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="confirmPassword"
                        className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-1"
                      >
                        {t("cpassword")}
                      </label>
                      <input
                        id="confirmPassword"
                        name="confirmPassword"
                        type="password"
                        autoComplete="new-password"
                        required
                        minLength={8}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="w-full rounded-md border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-gray-900 dark:text-zinc-100"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full rounded-md bg-black dark:bg-white px-4 py-2 text-sm font-medium text-white dark:text-black transition hover:bg-gray-900 dark:hover:bg-gray-200 disabled:opacity-60"
                  >
                    {isLoading ? t("reseting_password") : t("reset_password")}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </GuestRoute>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ResetPasswordContent />
    </Suspense>
  );
}
