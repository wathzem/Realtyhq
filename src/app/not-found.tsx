import Link from "next/link";

export default function NotFound() {
  return (
    <div className="grid min-h-[60vh] place-items-center px-5 text-center">
      <div>
        <p className="font-display text-6xl text-white">Not found</p>
        <p className="mt-3 text-mist">This page doesn&apos;t exist or you don&apos;t have access to it.</p>
        <Link href="/" className="mt-6 inline-block rounded-full border border-line px-5 py-2.5 text-sm text-white hover:bg-white/5">Go home</Link>
      </div>
    </div>
  );
}
