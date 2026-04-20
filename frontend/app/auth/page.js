'use client';

import { useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import GuestRoute from "@/components/auth/GuestRoute";
import AuthLayout from "@/components/auth/AuthLayout";
import LoginForm from "@/components/auth/LoginForm";

function AuthPageContent() {
  const { t } = useTranslation();
  const searchParams = useSearchParams();
  const router = useRouter();

  const notice = searchParams.get("notice");

  useEffect(() => {
    if (!notice) return;
    if (notice === "account_created") {
      toast.success(t("auth_notice_account_created"));
    } else if (notice === "password_updated") {
      toast.success(t("auth_notice_password_updated"));
    } else if (notice === "session_ended") {
      // Stable id: dedupes React Strict Mode double-effect and repeat navigations
      toast(t("auth_notice_session_ended"), {
        id: "auth-notice-session-ended",
        icon: "ℹ️",
        duration: 5000,
      });
    } else if (notice === "logged_out") {
      toast.success(t("auth_notice_logged_out"), {
        id: "auth-notice-logged-out",
        duration: 3000,
      });
    }
    router.replace("/auth", { scroll: false });
    // Omit `t` from deps: i18n can change `t` identity and re-fire duplicate toasts
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notice, router]);

  return (
    <AuthLayout
      showAccountNav={false}
      formTag={t("form_tag_secure")}
      formTitle={t("welcome_back")}
      formSubtitle={t("sign_in_continue")}
    >
      <div className="lx-form-content">
        <div className="lx-form-panel">
          <LoginForm />
        </div>
      </div>
    </AuthLayout>
  );
}

export default function AuthPage() {
  return (
    <GuestRoute>
      <AuthPageContent />
    </GuestRoute>
  );
}
