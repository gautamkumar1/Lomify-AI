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
    }
    router.replace("/auth", { scroll: false });
  }, [notice, router, t]);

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
