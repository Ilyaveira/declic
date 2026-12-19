// Navigation entre écrans sans import circulaire : main.ts enregistre l'accueil.
let accueilFn: () => void = () => {};
export const nav = {
  definirAccueil(fn: () => void) { accueilFn = fn; },
  accueil() { accueilFn(); },
};
