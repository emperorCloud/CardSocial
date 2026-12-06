import Image from 'next/image';
import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="flex min-h-dvh items-center justify-center p-6">
      <div className="card w-full max-w-md p-10 text-center">
        <Image src="/brand/logo.png" alt="CardSocial" width={150} height={42} className="mx-auto h-10 w-auto" />
        <p className="mt-8 font-display text-6xl font-extrabold text-gradient">404</p>
        <h1 className="mt-2 text-xl font-bold text-white">Page introuvable</h1>
        <p className="mt-2 text-sm text-zinc-400">Cette page n’existe pas ou a été déplacée.</p>
        <Link href="/" className="btn btn-primary mt-8">Retour à l’accueil</Link>
      </div>
    </div>
  );
}
