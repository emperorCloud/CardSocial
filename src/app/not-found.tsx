import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="max-w-md w-full border border-zinc-200 rounded-xl p-8 text-center">
        <h2 className="text-xl font-bold mb-2">Page introuvable</h2>
        <Link href="/" className="inline-block mt-4 px-5 py-2.5 rounded-lg bg-[#F97316] text-white text-sm font-semibold">
          Retour à l’accueil
        </Link>
      </div>
    </div>
  );
}
