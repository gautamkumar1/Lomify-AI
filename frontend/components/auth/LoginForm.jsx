'use client';

import { useState, useEffect, useRef } from "react";
import { useLoginUserMutation, useVerifyOtpMutation } from "@/lib/ApiSlice";
import { useTranslation } from "react-i18next";
import Cookies from "js-cookie";
import { getAuthCookieOptions, getRefreshCookieOptions } from "@/lib/cookieOptions";
import { HidePassword, ShowPassword } from "@/Icons/Icons";
import { stagger, fadeUp } from "@/components/auth/AuthLayout";
import { showError, showSuccess, errorFromAPI } from "@/lib/toast";
import { motion } from "framer-motion";

const OTP_RESEND_SECONDS = 30;

function _setAuthCookies(data) {
  Cookies.set("access_token", data.access_token, getAuthCookieOptions());
  Cookies.set("refresh_token", data.refresh_token, getRefreshCookieOptions());
  if (data.admin !== undefined) {
    Cookies.set("is_admin", data.admin ? "true" : "false", getAuthCookieOptions());
  }
}

export default function LoginForm() {
  const { t } = useTranslation();
  const [loginUser, { isLoading }] = useLoginUserMutation();
  const [verifyOtp, { isLoading: isVerifying }] = useVerifyOtpMutation();
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [focused, setFocused] = useState(null);
  const [otpPending, setOtpPending] = useState(null);
  const [otp, setOtp] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);
  const timerRef = useRef(null);

  // Start / clear the resend countdown whenever otpPending changes
  useEffect(() => {
    if (!otpPending) return;
    setResendCooldown(OTP_RESEND_SECONDS);
    timerRef.current = setInterval(() => {
      setResendCooldown((s) => {
        if (s <= 1) {
          clearInterval(timerRef.current);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [otpPending]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) { showError("EMAIL_REQUIRED"); return; }
    if (!password.trim()) { showError("PASSWORD_REQUIRED"); return; }
    try {
      const data = await loginUser({ email, password }).unwrap();
      if (data.otp_required) {
        setOtpPending({
          userId: data.user_id,
          tenantId: data.tenant_id,
          sessionId: data.session_id,
        });
        setOtp("");
        return;
      }
      _setAuthCookies(data);
      showSuccess("LOGIN_SUCCESS");
      window.location.href = "/chat";
    } catch (err) {
      errorFromAPI(err, "LOGIN_FAILED");
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (!otp.trim()) { showError("OTP_REQUIRED"); return; }
    try {
      const data = await verifyOtp({
        user_id: otpPending.userId,
        tenant_id: otpPending.tenantId,
        session_id: otpPending.sessionId,
        otp,
      }).unwrap();
      _setAuthCookies(data);
      showSuccess("LOGIN_SUCCESS");
      window.location.href = "/chat";
    } catch (err) {
      errorFromAPI(err, "OTP_FAILED");
    }
  };

  const handleResend = async () => {
    if (resendCooldown > 0 || !email.trim() || !password.trim()) return;
    try {
      const data = await loginUser({ email, password }).unwrap();
      if (data.otp_required) {
        // Updating otpPending triggers the useEffect which resets the countdown
        setOtpPending({
          userId: data.user_id,
          tenantId: data.tenant_id,
          sessionId: data.session_id,
        });
        setOtp("");
        showSuccess("OTP_RESENT");
      }
    } catch (err) {
      errorFromAPI(err, "RESEND_FAILED");
    }
  };

  const handleBack = () => {
    clearInterval(timerRef.current);
    setOtpPending(null);
    setOtp("");
    setResendCooldown(0);
  };

  if (otpPending) {
    return (
      <motion.form
        onSubmit={handleVerifyOtp}
        variants={stagger}
        initial="hidden"
        animate="visible"
      >
        {/* Description */}
        <motion.p
          variants={fadeUp}
          style={{ fontSize: "12px", color: "var(--lx-text-muted)", lineHeight: "1.6", marginBottom: "24px" }}
        >
          {t("otp_step_subtitle")}
        </motion.p>

        {/* Code input */}
        <motion.div variants={fadeUp} className="lx-field">
          <label className="lx-label">{t("verification_code")}</label>
          <input
            type="text"
            inputMode="numeric"
            pattern="[0-9]{6}"
            maxLength={6}
            autoComplete="one-time-code"
            required
            placeholder="000000"
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
            onFocus={() => setFocused("otp")}
            onBlur={() => setFocused(null)}
            className={`lx-input${focused === "otp" ? " lx-focused" : ""}`}
          />
          <div className={`lx-bar${focused === "otp" ? " lx-bar-on" : ""}`} />
        </motion.div>

        {/* Verify button */}
        <motion.button
          variants={fadeUp}
          type="submit"
          disabled={isVerifying}
          className="lx-submit"
        >
          {isVerifying
            ? t("verifying") + "…"
            : <>{t("verify_code")} <span className="lx-arrow">→</span></>}
        </motion.button>

        {/* Resend + back row */}
        <motion.div variants={fadeUp} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "16px" }}>
          <button
            type="button"
            onClick={handleBack}
            className="lx-forgot"
          >
            {t("otp_back")}
          </button>

          <button
            type="button"
            disabled={resendCooldown > 0 || isLoading}
            onClick={handleResend}
            className="lx-forgot"
            style={{ opacity: resendCooldown > 0 ? 0.5 : 1, cursor: resendCooldown > 0 ? "default" : "pointer" }}
          >
            {isLoading
              ? t("sending") + "…"
              : resendCooldown > 0
                ? t("otp_resend_cooldown", { seconds: resendCooldown })
                : t("resend_code")}
          </button>
        </motion.div>
      </motion.form>
    );
  }

  return (
    <motion.form
      onSubmit={handleSubmit}
      variants={stagger}
      initial="hidden"
      animate="visible"
    >
      <motion.div variants={fadeUp} className="lx-field">
        <label className="lx-label">{t("email_address")}</label>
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
        <label className="lx-label">{t("password")}</label>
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
          {t("forgot_password")}
        </a>
      </motion.div>

      <motion.button
        variants={fadeUp}
        type="submit"
        disabled={isLoading}
        className="lx-submit"
      >
        {isLoading
          ? t("signing_in") + "…"
          : <>{t("sign_in")} <span className="lx-arrow">→</span></>}
      </motion.button>
    </motion.form>
  );
}
