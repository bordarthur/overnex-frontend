import { useEffect } from 'react';

/** Título da aba do navegador nas telas do app: "Overnex · <título>". */
export function useTituloDaAba(titulo: string) {
  useEffect(() => {
    document.title = `Overnex · ${titulo}`;
  }, [titulo]);
}
