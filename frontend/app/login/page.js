'use client';

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { LumaSpin } from "@/components/ui/luma-spin";
import { LomexAILogo } from "@/Icons/Icons";

export default function LoginRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/auth");
  }, [router]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-6 bg-white dark:bg-[#0d0d0d]">
      <LomexAILogo size={36} />
      <LumaSpin size="md" />
      <p className="text-[13px] font-medium text-zinc-400 dark:text-zinc-500 tracking-wide">
        Redirecting to sign in…
      </p>
    </div>
  );
}
