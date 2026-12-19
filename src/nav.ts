// Navigation entre écrans sans import circulaire : main.ts enregistre l'accueil.
let accueilFn: (message?: string) => void = () => {};
export const nav = {
  definirAccueil(fn: (message?: string) => void) { accueilFn = fn; },
  accueil(message?: string) { accueilFn(message); },
};
