'use client';

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="max-w-md w-full border border-zinc-200 rounded-xl p-8 text-center">
        <h2 className="text-xl font-bold mb-2">Interruption temporaire</h2>
        <p className="text-sm text-zinc-600 mb-6">Un incident technique est survenu. Réessayez dans un instant.</p>
        <button
          type="button"
          onClick={reset}
          className="px-5 py-2.5 rounded-lg bg-[#09090B] text-white text-sm font-semibold cursor-pointer"
        >
          Réessayer
        </button>
      </div>
    </div>
  );
}
