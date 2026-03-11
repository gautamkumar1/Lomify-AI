'use client';

import Image from "next/image";
import { useState } from "react";
import { useRegisterUserMutation } from "@/lib/ApiSlice";
import { useTranslation } from "react-i18next";
import { HidePassword, LomexLogo, ShowPassword } from "@/Icons/Icons";
import GuestRoute from "@/components/auth/GuestRoute";
import { showError, showSuccess, errorFromAPI } from "@/lib/toast";

export default function LomexAISignUp() {
  const {t} = useTranslation();
  const [registerUser, { isLoading }] = useRegisterUserMutation();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [tenant, setTenant] = useState("default");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const validateForm = () => {
    if (!formData.fullName.trim()) {
      return 'FULL_NAME_REQUIRED';
    }

    if (formData.fullName.length < 3) {
      return 'FULL_NAME_MIN_LENGTH';
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(formData.email)) {
      return 'VALID_EMAIL_REQUIRED';
    }

    if (formData.password.length < 8) {
      return 'PASSWORD_MIN_LENGTH';
    }

    if (!/[A-Z]/.test(formData.password)) {
      return 'PASSWORD_UPPERCASE_REQUIRED';
    }

    if (!/[0-9]/.test(formData.password)) {
      return 'PASSWORD_NUMBER_REQUIRED';
    }

    if (formData.password !== formData.confirmPassword) {
      return 'PASSWORDS_NO_MATCH';
    }

    return null;
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };
  const handleSubmit = async (e) => {
    e.preventDefault();

    const validationError = validateForm();

    if (validationError) {
      showError(validationError);
      return;
    }

    if (!acceptedTerms) {
      showError('ACCEPT_TERMS_REQUIRED');
      return;
    }

    try {

      const data = await registerUser({
            email: formData.email,
            password: formData.password,
            full_name: formData.fullName,
            tenant_slug: tenant
          }).unwrap();

      if (!data) {
        throw new Error("Registration failed");
      }

      showSuccess('REGISTER_SUCCESS');
      window.location.href = "/login";
    } catch (err) {
      errorFromAPI(err, 'REGISTER_FAILED');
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
                  <label htmlFor="tenant" className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-1">
    {t('tenant') || "Tenant"}
  </label>
                <select
                  value={tenant}
                  onChange={(e) => setTenant(e.target.value)}
                  className="w-full rounded-md border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-gray-900 dark:text-zinc-100 shadow-sm focus:ring-2 focus:ring-gray-200 dark:focus:ring-zinc-700"
                >
                  <option value="lomex-ai">{t('default')}</option>
                </select>
              </div>

              <div>
                 <label htmlFor="fullName" className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-1">
    {t('full_name')}
  </label>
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
                  <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-1">
    {t('email_address')}
  </label>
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
  <label htmlFor="password" className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-1">
    {t('password')}
  </label>                <div className="relative">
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
                    <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-1">
    {t('cpassword')}
  </label>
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