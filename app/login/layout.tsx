import type { Metadata } from "next";
import { tm } from "@/lib/tr";
const metadata: Metadata = { title: "Connexion", robots: { index: false, follow: false } };

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return children;
}

export const generateMetadata = () => tm(metadata);
