'use client';

import { useState } from "react";
import { useRegisterUserMutation } from "@/lib/ApiSlice";
import { useTranslation } from "react-i18next";
import { HidePassword, ShowPassword } from "@/Icons/Icons";
import GuestRoute from "@/components/auth/GuestRoute";
import AuthLayout, { stagger, fadeUp } from "@/components/auth/AuthLayout";
import { showError, showSuccess, errorFromAPI } from "@/lib/toast";
import { motion } from "framer-motion";

export default function LomexAISignUp() {
  const { t } = useTranslation();
  const [registerUser, { isLoading }] = useRegisterUserMutation();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [tenant, setTenant] = useState("lomex-ai");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const validateForm = () => {
    if (!formData.fullName.trim()) return 'FULL_NAME_REQUIRED';
    if (formData.fullName.length < 3) return 'FULL_NAME_MIN_LENGTH';
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) return 'VALID_EMAIL_REQUIRED';
    if (formData.password.length < 8) return 'PASSWORD_MIN_LENGTH';
    if (!/[A-Z]/.test(formData.password)) return 'PASSWORD_UPPERCASE_REQUIRED';
    if (!/[0-9]/.test(formData.password)) return 'PASSWORD_NUMBER_REQUIRED';
    if (formData.password !== formData.confirmPassword) return 'PASSWORDS_NO_MATCH';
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
        tenant_slug: tenant,
      }).unwrap();
      if (!data) throw new Error("Registration failed");
      showSuccess('REGISTER_SUCCESS');
      window.location.href = "/login";
    } catch (err) {
      errorFromAPI(err, 'REGISTER_FAILED');
    }
  };

  return (
    <GuestRoute>
      <AuthLayout
        formTag="Get started"
        formTitle={t('create_an_account') || "Create an account"}
        formSubtitle={t('sign_up_heading') || "Sign up to get started."}
        navLabel={t('already_account') || "Already have an account?"}
        navHref="/login"
        navLinkText={t('sign_in') || "Sign in"}
      >
        <motion.form onSubmit={handleSubmit} variants={stagger}>
          <motion.div variants={fadeUp} className="lx-field">
            <label className="lx-label" htmlFor="tenant">{t('tenant') || "Workspace"}</label>
            <select
              id="tenant"
              value={tenant}
              onChange={(e) => setTenant(e.target.value)}
              className="lx-input"
            >
              <option value="lomex-ai">{t('default') || "Default"}</option>
            </select>
          </motion.div>

          <motion.div variants={fadeUp} className="lx-field">
            <label className="lx-label" htmlFor="fullName">{t('full_name')}</label>
            <input
              type="text"
              id="fullName"
              name="fullName"
              autoComplete="name"
              required
              placeholder={t('full_name')}
              value={formData.fullName}
              onChange={handleChange}
              className="lx-input"
            />
          </motion.div>

          <motion.div variants={fadeUp} className="lx-field">
            <label className="lx-label" htmlFor="email">{t('email_address')}</label>
            <input
              type="email"
              id="email"
              name="email"
              autoComplete="email"
              required
              placeholder={t('email_address')}
              value={formData.email}
              onChange={handleChange}
              className="lx-input"
            />
          </motion.div>

          <motion.div variants={fadeUp} className="lx-field">
            <label className="lx-label" htmlFor="password">{t('password')}</label>
            <div className="lx-pw-wrap">
              <input
                type={showPassword ? "text" : "password"}
                id="password"
                name="password"
                autoComplete="new-password"
                required
                placeholder={t('password')}
                value={formData.password}
                onChange={handleChange}
                className="lx-input"
              />
              <button
                type="button"
                tabIndex={-1}
                onClick={() => setShowPassword(!showPassword)}
                className="lx-pw-btn"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <HidePassword /> : <ShowPassword />}
              </button>
            </div>
          </motion.div>

          <motion.div variants={fadeUp} className="lx-field">
            <label className="lx-label" htmlFor="confirmPassword">{t('cpassword')}</label>
            <div className="lx-pw-wrap">
              <input
                type={showConfirmPassword ? "text" : "password"}
                id="confirmPassword"
                name="confirmPassword"
                autoComplete="new-password"
                required
                placeholder={t('cpassword')}
                value={formData.confirmPassword}
                onChange={handleChange}
                className="lx-input"
              />
              <button
                type="button"
                tabIndex={-1}
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="lx-pw-btn"
                aria-label={showConfirmPassword ? "Hide password" : "Show password"}
              >
                {showConfirmPassword ? <HidePassword /> : <ShowPassword />}
              </button>
            </div>
          </motion.div>

          <motion.div variants={fadeUp} className="lx-terms">
            <input
              type="checkbox"
              id="terms"
              checked={acceptedTerms}
              onChange={(e) => setAcceptedTerms(e.target.checked)}
            />
            <label htmlFor="terms">
              {t('agree_to_the')}{" "}
              <a href="/terms">{t('term_of_service')}</a>
              {" "}{t('and')}{" "}
              <a href="/privacy">{t('privacy_policy')}</a>
            </label>
          </motion.div>

          <motion.button
            variants={fadeUp}
            type="submit"
            disabled={isLoading}
            className="lx-submit"
          >
            {isLoading ? t('creating_account') + "…" : t('create_account')}
          </motion.button>

          <motion.p variants={fadeUp} className="lx-register">
            {t('already_account') || "Already have an account?"}{" "}
            <a href="/login">{t('sign_in') || "Sign in"}</a>
          </motion.p>
        </motion.form>
      </AuthLayout>
    </GuestRoute>
  );
}
