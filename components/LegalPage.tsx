import Link from "next/link";
import { BUSINESS } from "@/lib/catalog";

export default function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen w-full bg-amber-50/40 text-slate-800">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-3xl px-4 py-4">
          <Link href="/" className="text-xl font-bold text-emerald-700">
            🐾 {BUSINESS.name}
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl space-y-4 px-4 py-10 leading-relaxed [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-bold [&_li]:ml-5 [&_li]:list-disc">
        <h1 className="text-3xl font-extrabold text-slate-900">{title}</h1>
        {children}
        {BUSINESS.email && (
          <p className="pt-8 text-sm text-slate-500">
            Questions? Email{" "}
            <a className="text-emerald-700 underline" href={`mailto:${BUSINESS.email}`}>
              {BUSINESS.email}
            </a>
            .
          </p>
        )}
        <Link href="/" className="inline-block pt-2 font-semibold text-emerald-700 hover:underline">
          ← Back to the site
        </Link>
      </main>
    </div>
  );
}
