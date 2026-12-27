import {Download, Share, WifiOff, X} from 'lucide-react';
import {useState} from 'react';
import {useOnlineStatus, usePWAInstall} from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export function PWAInstallButton({compact = false}: PWAInstallButtonProps) {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    if (compact) return null;
    return (
      <p className="text-sm text-slate-600 dark:text-slate-300">
        Application déjà installée sur cet appareil (mode autonome actif).
      </p>
    );
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`inline-flex items-center justify-center gap-2 rounded-lg bg-[#0B1938] text-white hover:bg-[#132957] dark:bg-sky-600 dark:hover:bg-sky-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          compact ? 'px-3 py-2 text-xs font-medium' : 'px-4 py-2.5 text-sm font-medium'
        }`}
      >
        <Download className="h-4 w-4" />
        Installer l’application
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            compact ? 'px-3 py-2 text-xs font-medium' : 'px-4 py-2.5 text-sm font-medium'
          }`}
        >
          <Share className="h-4 w-4" />
          Installer sur iPhone / iPad
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
            <div className="w-full max-w-sm rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1A30] p-6 shadow-xl">
              <div className="flex items-start justify-between gap-4">
                <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                  Installer sur iPhone / iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  aria-label="Fermer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ol className="mt-4 space-y-2.5 text-sm text-slate-600 dark:text-slate-300 list-decimal list-inside leading-relaxed">
                <li>
                  Touchez le bouton <strong className="text-slate-900 dark:text-white">Partager</strong> dans la barre de Safari.
                </li>
                <li>
                  Faites défiler vers le bas puis touchez{' '}
                  <strong className="text-slate-900 dark:text-white">Sur l’écran d’accueil</strong>.
                </li>
                <li>
                  Validez avec <strong className="text-slate-900 dark:text-white">Ajouter</strong> pour utiliser VTC-PLANNING hors connexion.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full rounded-lg bg-[#0B1938] py-2.5 text-sm font-medium text-white hover:bg-[#132957] cursor-pointer"
              >
                Compris
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  if (compact) return null;
  return (
    <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
      Ouvrez VTC-PLANNING dans Chrome, Edge ou Safari mobile puis utilisez l’option « Installer l’application » ou « Ajouter à l’écran d’accueil » du navigateur.
    </p>
  );
}

export function OfflineBanner() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-20 left-4 right-4 z-50 lg:bottom-4 lg:left-auto lg:right-6 flex items-center gap-2.5 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/90 px-4 py-2.5 text-xs font-medium text-amber-900 dark:text-amber-100 shadow-lg">
      <WifiOff className="h-4 w-4 shrink-0" />
      <span>Mode hors connexion actif — vos données locales restent accessibles et enregistrées.</span>
    </div>
  );
}
