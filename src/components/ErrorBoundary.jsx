import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'Error inesperado al renderizar el tablero.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F7F6FA] p-6 text-[#292035] dark:bg-[#120E19] dark:text-[#F3F0F8]">
          <div className="max-w-md rounded-2xl border border-[#E5E0EB] bg-white p-6 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h1 className="font-display text-lg font-bold text-[#682C7C] dark:text-[#F2BB39]">
              No se pudo renderizar esta vista
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-[#635C72] dark:text-slate-300">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 rounded-xl bg-[#682C7C] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#532163]"
            >
              Recargar tablero
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
