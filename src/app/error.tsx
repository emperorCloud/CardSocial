'use client';

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="flex min-h-dvh items-center justify-center p-6">
      <div className="card w-full max-w-md p-8 text-center">
        <h1 className="text-xl font-bold text-white">Interruption temporaire</h1>
        <p className="mt-2 text-sm text-zinc-400">Un incident technique est survenu. Réessayez dans un instant.</p>
        <button type="button" onClick={reset} className="btn btn-primary mt-6">
          Réessayer
        </button>
      </div>
    </div>
  );
}
