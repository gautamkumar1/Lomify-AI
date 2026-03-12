'use client';

import { useState, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useTranslation } from "react-i18next";
import GuestRoute from "@/components/auth/GuestRoute";
import AuthLayout from "@/components/auth/AuthLayout";
import LoginForm from "@/components/auth/LoginForm";
import RegisterForm from "@/components/auth/RegisterForm";

const TAB_LOGIN = "login";
const TAB_REGISTER = "register";

const formTransition = {
  initial: (direction) => ({
    opacity: 0,
    x: direction > 0 ? 24 : -24,
    filter: "blur(4px)",
  }),
  animate: {
    opacity: 1,
    x: 0,
    filter: "blur(0px)",
    transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] },
  },
  exit: (direction) => ({
    opacity: 0,
    x: direction > 0 ? -24 : 24,
    filter: "blur(4px)",
    transition: { duration: 0.28, ease: [0.22, 1, 0.36, 1] },
  }),
};

function AuthPageContent() {
  const { t } = useTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  const [tab, setTabState] = useState(
    tabParam === TAB_REGISTER ? TAB_REGISTER : TAB_LOGIN
  );
  const [direction, setDirection] = useState(0);

  useEffect(() => {
    const want = tabParam === TAB_REGISTER ? TAB_REGISTER : TAB_LOGIN;
    setTabState(want);
  }, [tabParam]);

  const setTab = (nextTab) => {
    setDirection(nextTab === TAB_REGISTER ? 1 : -1);
    setTabState(nextTab);
    const params = new URLSearchParams(searchParams.toString());
    if (nextTab === TAB_REGISTER) {
      params.set("tab", TAB_REGISTER);
    } else {
      params.delete("tab");
    }
    const query = params.toString();
    router.replace(query ? `/auth?${query}` : "/auth", { scroll: false });
  };

  const isLogin = tab === TAB_LOGIN;

  return (
    <AuthLayout
      formTag={isLogin ? "Secure access" : "Get started"}
      formTitle={
        isLogin
          ? (t("welcome_back") || "Welcome back.")
          : (t("create_an_account") || "Create an account")
      }
      formSubtitle={
        isLogin
          ? (t("please_Sign_in") || "Sign in to continue to your workspace.")
          : (t("sign_up_heading") || "Sign up to get started.")
      }
      navLabel={
        isLogin
          ? (t("no_account") || "No account?")
          : (t("already_account") || "Already have an account?")
      }
      navHref={isLogin ? "/auth?tab=register" : "/auth"}
      navLinkText={
        isLogin
          ? (t("create_account") || "Sign up")
          : (t("sign_in") || "Sign in")
      }
      onSwitchAuthMode={() =>
        setTab(isLogin ? TAB_REGISTER : TAB_LOGIN)
      }
    >
      <div className="lx-form-content">
        <AnimatePresence mode="wait" initial={false} custom={direction}>
          {isLogin ? (
            <motion.div
              key="login"
              custom={direction}
              variants={formTransition}
              initial="initial"
              animate="animate"
              exit="exit"
              className="lx-form-panel"
            >
              <LoginForm onSwitchToRegister={() => setTab(TAB_REGISTER)} />
            </motion.div>
          ) : (
            <motion.div
              key="register"
              custom={direction}
              variants={formTransition}
              initial="initial"
              animate="animate"
              exit="exit"
              className="lx-form-panel"
            >
              <RegisterForm onSwitchToLogin={() => setTab(TAB_LOGIN)} />
            </motion.div>
          )}
        </AnimatePresence>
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
