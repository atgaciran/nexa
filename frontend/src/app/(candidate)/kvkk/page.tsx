"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function CandidateKVKKRedirectPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/my-status");
  }, [router]);
  return null;
}
