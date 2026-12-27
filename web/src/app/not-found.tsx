import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-[70vh] place-items-center px-5 text-center">
      <div>
        <p className="font-display text-6xl font-semibold text-brand-600">404</p>
        <h1 className="mt-4 font-display text-2xl font-semibold text-ink">This page doesn&apos;t exist</h1>
        <Link href="/" className="mt-6 inline-block text-sm font-semibold text-brand-600 hover:underline">Back to home →</Link>
      </div>
    </main>
  );
}
