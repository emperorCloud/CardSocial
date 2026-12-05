'use client';

import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Une erreur inattendue est survenue.',
    };
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-white text-[#09090B] flex items-center justify-center p-6">
          <div className="max-w-lg w-full border border-zinc-200 rounded-xl p-8 bg-white">
            <div className="flex items-center gap-3 text-[#F97316] mb-4">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h2 className="text-xl font-bold text-[#09090B]">
                Interruption temporaire
              </h2>
            </div>
            <p className="text-sm text-zinc-600 leading-relaxed mb-6">
              Un incident technique est survenu lors du chargement des données. Vous pouvez actualiser l’application pour reprendre votre session.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#09090B] text-white text-sm font-semibold hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Recharger l’interface
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
