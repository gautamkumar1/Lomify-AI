'use client';

import Image from "next/image";
import { useState } from "react";
import { useRegisterUserMutation } from "@/lib/ApiSlice";
import { useTranslation } from "react-i18next";
import { HidePassword, LomexLogo, ShowPassword } from "@/Icons/Icons";
import GuestRoute from "@/components/auth/GuestRoute";

export default function LomexAISignUp() {
  const {t} = useTranslation();
  const [registerUser, { isLoading, isError, error }] = useRegisterUserMutation();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [tenant, setTenant] = useState("default");
  const [formError, setFormError] = useState("");
  const [success, setSuccess] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const validateForm = () => {
    if (!formData.fullName.trim()) {
      return t('full_name_required') || "Full name is required";
    }

    if (formData.fullName.length < 3) {
      return t('full_name_min_length') || "Full name must be at least 3 characters";
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(formData.email)) {
      return t('valid_email_required') || "Enter a valid email address";
    }

    if (formData.password.length < 8) {
      return t('password_min_length') || "Password must be at least 8 characters";
    }

    if (!/[A-Z]/.test(formData.password)) {
      return t('password_uppercase_required') || "Password must contain at least one uppercase letter";
    }

    if (!/[0-9]/.test(formData.password)) {
      return t('password_number_required') || "Password must contain at least one number";
    }

    if (formData.password !== formData.confirmPassword) {
      return t('passwords_no_match') || "Passwords do not match";
    }

    return null;
  };

  const handleChange = (e) => {
    setFormError("");
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };
  const handleSubmit = async (e) => {
    e.preventDefault();

    setFormError("");
    setSuccess("");
    const validationError = validateForm();

    if (validationError) {
      setFormError(validationError);
      return;
    }

    if (!acceptedTerms) {
      setFormError(t('accept_terms_required') || "You must accept the Terms of Service");
      return;
    }

    try {

      const res = await registerUser({
            email: formData.email,
            password: formData.password,
            full_name: formData.fullName,
            tenant_slug: tenant
          }).unwrap();

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || t('register_failed') || "Registration failed");
      }

      setSuccess(t('account_created_success') || "Account created successfully!");
    } catch (err) {
      setFormError(err.message);
    } 
  };

  return (
    <GuestRoute>
      <div className="min-h-screen bg-white dark:bg-zinc-900 flex items-center justify-center">
      <div className="flex w-full items-center justify-center">
        <div className="w-full max-w-md space-y-8 px-4 py-10">
          <div className="text-center">
            <div className="flex justify-center mb-6">
              <LomexLogo/>
            </div>
            <h2 className="mt-6 text-3xl font-bold text-black dark:text-white">{t('create_an_account')}</h2>
            <p className="text-gray-500 dark:text-zinc-400 mt-2 text-sm">{t('sign_up_heading')}</p>
          </div>

          <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
            <div className="space-y-4">
              <div>
                <select
                  value={tenant}
                  onChange={(e) => setTenant(e.target.value)}
                  className="w-full rounded-md border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-gray-900 dark:text-zinc-100 shadow-sm focus:ring-2 focus:ring-gray-200 dark:focus:ring-zinc-700"
                >
                  <option value="lomex-ai">{t('default')}</option>
                </select>
              </div>

              <div>
                <label className="sr-only" htmlFor="fullName">{t('full_name')}</label>
                <input
                  type="text"
                  id="fullName"
                  name="fullName"
                  autoComplete="name"
                  required
                  placeholder={t('full_name')}
                  value={formData.fullName}
                  onChange={handleChange}
                  className="w-full rounded-md border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-gray-900 dark:text-zinc-100 placeholder-gray-400 dark:placeholder-zinc-500 shadow-sm outline-none transition focus:border-gray-400 dark:focus:border-zinc-600 focus:ring-2 focus:ring-gray-200 dark:focus:ring-zinc-700"
                />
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
                  value={formData.email}
                  onChange={handleChange}
                  className="w-full rounded-md border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-gray-900 dark:text-zinc-100 placeholder-gray-400 dark:placeholder-zinc-500 shadow-sm outline-none transition focus:border-gray-400 dark:focus:border-zinc-600 focus:ring-2 focus:ring-gray-200 dark:focus:ring-zinc-700"
                />
              </div>

              {/* Password */}
              <div>
                <label className="sr-only" htmlFor="password">{t('password')}</label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    id="password"
                    name="password"
                    autoComplete="new-password"
                    required
                    placeholder={t('password')}
                    value={formData.password}
                    onChange={handleChange}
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
                    <span className="sr-only">{showPassword ? "Hide password" : "Show password"}</span>
                  </button>
                </div>
              </div>

              {/* Confirm Password */}
              <div>
                <label className="sr-only" htmlFor="confirmPassword">{t('cpassword')}</label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    id="confirmPassword"
                    name="confirmPassword"
                    autoComplete="new-password"
                    required
                    placeholder={t('cpassword')}
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    className="w-full rounded-md border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 pr-10 text-sm text-gray-900 dark:text-zinc-100 placeholder-gray-400 dark:placeholder-zinc-500 shadow-sm outline-none transition focus:border-gray-400 dark:focus:border-zinc-600 focus:ring-2 focus:ring-gray-200 dark:focus:ring-zinc-700"
                  />
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-0 top-0 h-full w-10 flex items-center justify-center text-gray-400 dark:text-zinc-500 hover:text-gray-600 dark:hover:text-zinc-300 transition"
                  >
                    {showConfirmPassword ? (
                      <HidePassword/>
                    ) : (
                     <ShowPassword/>
                    )}
                    <span className="sr-only">{showConfirmPassword ? "Hide password" : "Show password"}</span>
                  </button>
                </div>
              </div>

              {/* Terms */}
              <div className="flex items-start gap-2">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-black dark:accent-white"
                />
                <label htmlFor="terms" className="text-sm text-gray-600 dark:text-zinc-400 cursor-pointer">
                  {t('agree_to_the')}{" "}
                  <a href="/terms" className="underline text-gray-800 dark:text-zinc-300 hover:text-black dark:hover:text-white transition">{t('term_of_service')}</a>
                  {" "}{t('and')}{" "}
                  <a href="/privacy" className="underline text-gray-800 dark:text-zinc-300 hover:text-black dark:hover:text-white transition">{t('privacy_policy')}</a>
                </label>
              </div>

            </div>
            <div>
              <button
                disabled={isLoading}
                type="submit"
                className="w-full rounded-md bg-black dark:bg-white px-4 py-2 text-sm font-medium text-white dark:text-black transition hover:bg-gray-900 dark:hover:bg-gray-200 active:bg-gray-800 dark:active:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-400 dark:focus:ring-zinc-500"
              >
              {isLoading ? t('creating_account') + "..." : t('create_account')}              
              </button>
            </div>

            {isError && (
              <p className="text-red-500 dark:text-red-400 text-sm">
                {error?.data?.message || t('register_failed') || "Register failed"}
              </p>
            )}
            <p className="text-center text-sm text-gray-500 dark:text-zinc-400">
              {t('already_account')}?{" "}
              <a href="/login" className="underline text-gray-800 dark:text-zinc-300 hover:text-black dark:hover:text-white transition">
               {t('sign_in')}
              </a>
            </p>

          </form>
        </div>
      </div>
    </div>
    </GuestRoute>
  );
}