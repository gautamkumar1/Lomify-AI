'use client';

import { useState } from "react";
import { useLoginUserMutation } from "@/lib/ApiSlice";
import { useTranslation } from "react-i18next";
import Cookies from "js-cookie";
import { getAuthCookieOptions, getRefreshCookieOptions } from "@/lib/cookieOptions";
import { HidePassword, ShowPassword } from "@/Icons/Icons";
import { stagger, fadeUp } from "@/components/auth/AuthLayout";
import { showError, showSuccess, errorFromAPI } from "@/lib/toast";
import { motion } from "framer-motion";

export default function LoginForm({ onSwitchToRegister }) {
  const { t } = useTranslation();
  const [loginUser, { isLoading }] = useLoginUserMutation();
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [tenant, setTenant] = useState("default");
  const [focused, setFocused] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) {
      showError("EMAIL_REQUIRED");
      return;
    }
    if (!password.trim()) {
      showError("PASSWORD_REQUIRED");
      return;
    }
    try {
      const data = await loginUser({
        email,
        password,
        tenant_slug: tenant,
      }).unwrap();
      Cookies.set("access_token", data.access_token, getAuthCookieOptions());
      Cookies.set("refresh_token", data.refresh_token, getRefreshCookieOptions());
      if (data.admin !== undefined) {
        Cookies.set(
          "is_admin",
          data.admin ? "true" : "false",
          getAuthCookieOptions()
        );
      }
      showSuccess("LOGIN_SUCCESS");
      window.location.href = "/chat";
    } catch (err) {
      errorFromAPI(err, "LOGIN_FAILED");
    }
  };

  return (
    <motion.form
      onSubmit={handleSubmit}
      variants={stagger}
      initial="hidden"
      animate="visible"
    >
      <motion.div variants={fadeUp} className="lx-field">
        <label className="lx-label">{t("tenant") || "Workspace"}</label>
        <select
          value={tenant}
          onChange={(e) => setTenant(e.target.value)}
          onFocus={() => setFocused("tenant")}
          onBlur={() => setFocused(null)}
          className={`lx-input${focused === "tenant" ? " lx-focused" : ""}`}
        >
          <option value="lomex-ai">{t("default") || "Default"}</option>
        </select>
        <div className={`lx-bar${focused === "tenant" ? " lx-bar-on" : ""}`} />
      </motion.div>

      <motion.div variants={fadeUp} className="lx-field">
        <label className="lx-label">{t("email_address") || "Email address"}</label>
        <input
          type="email"
          autoComplete="email"
          required
          placeholder="you@company.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onFocus={() => setFocused("email")}
          onBlur={() => setFocused(null)}
          className={`lx-input${focused === "email" ? " lx-focused" : ""}`}
        />
        <div className={`lx-bar${focused === "email" ? " lx-bar-on" : ""}`} />
      </motion.div>

      <motion.div variants={fadeUp} className="lx-field">
        <label className="lx-label">{t("password") || "Password"}</label>
        <div className="lx-pw-wrap">
          <input
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
            placeholder="••••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onFocus={() => setFocused("password")}
            onBlur={() => setFocused(null)}
            className={`lx-input${focused === "password" ? " lx-focused" : ""}`}
          />
          <button
            type="button"
            tabIndex={-1}
            onClick={() => setShowPassword((v) => !v)}
            className="lx-pw-btn"
          >
            {showPassword ? <HidePassword /> : <ShowPassword />}
          </button>
        </div>
        <div className={`lx-bar${focused === "password" ? " lx-bar-on" : ""}`} />
      </motion.div>

      <motion.div variants={fadeUp} className="lx-forgot-row">
        <a href="/forgot-password" className="lx-forgot">
          {t("forgot_password") || "Forgot password"}?
        </a>
      </motion.div>

      <motion.button
        variants={fadeUp}
        type="submit"
        disabled={isLoading}
        className="lx-submit"
      >
        {isLoading
          ? (t("signing_in") || "Signing in") + "…"
          : (
              <>
                {t("sign_in") || "Sign in"} <span className="lx-arrow">→</span>
              </>
            )}
      </motion.button>

      <motion.p variants={fadeUp} className="lx-register">
        {t("no_account") || "Don't have an account?"}{" "}
        {onSwitchToRegister ? (
          <button
            type="button"
            onClick={onSwitchToRegister}
            className="lx-register-btn"
          >
            {t("create_account") || "Create one"}
          </button>
        ) : (
          <a href="/auth?tab=register">{t("create_account") || "Create one"}</a>
        )}
      </motion.p>
    </motion.form>
  );
}
