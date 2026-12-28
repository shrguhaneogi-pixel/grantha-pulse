"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback } from "react";
import { GranthaStudio } from "@/components/GranthaStudio";
import { IndiaGateLanding } from "@/components/landing/IndiaGateLanding";
import { languages, type LanguageCode } from "@/lib/languages";

function isValidLanguage(value: string | null): value is LanguageCode {
  return value !== null && (languages as readonly string[]).includes(value);
}

function HomeRouter() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawLang = searchParams.get("lang");
  const validLang = isValidLanguage(rawLang) ? rawLang : null;

  const handleSelectLanguage = useCallback(
    (code: string) => {
      if (isValidLanguage(code)) {
        router.push(`/?lang=${encodeURIComponent(code)}`);
      }
    },
    [router],
  );

  if (validLang) {
    return <GranthaStudio initialLanguage={validLang} />;
  }

  return <IndiaGateLanding onSelectLanguage={handleSelectLanguage} />;
}

export default function Home() {
  return (
    <Suspense
      fallback={<div aria-hidden="true" className="min-h-screen bg-[#f4dec3]" />}
    >
      <HomeRouter />
    </Suspense>
  );
}
