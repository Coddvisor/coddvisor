// El CV que la persona guardó en este teléfono (RF-TAL-29, R17): dónde queda, si hay uno y cómo se borra. Va aparte de lo
// demás del CV porque Mi cuenta también lo usa: olvidar la cuenta en este teléfono lo borra (RF-TAL-16). Leerlo y
// escribirlo es solo de su página (cv/guardado.ts).

import { useSyncExternalStore } from "react";

/** Dónde queda en este navegador. Nunca va al servidor. */
export const CLAVE_DEL_CV = "coddvisor.talento.cv";

/** Si hay uno guardado. Un navegador que no deja guardar no tiene ninguno. */
export function hayCvGuardado(): boolean {
  try {
    return localStorage.getItem(CLAVE_DEL_CV) !== null;
  } catch {
    return false;
  }
}

/** Si hay uno, para una pantalla que sigue abierta mientras otra pestaña lo guarda o lo borra. */
export const useHayCvGuardado = (): boolean =>
  useSyncExternalStore((avisar) => {
    window.addEventListener("storage", avisar);
    return () => window.removeEventListener("storage", avisar);
  }, hayCvGuardado);

/** Con esta clave se avisa a las demás pestañas que la persona olvidó su cuenta aquí. Se pone y se quita: no queda. */
export const AVISO_DE_OLVIDO = `${CLAVE_DEL_CV}.olvido`;

/**
 * Al olvidar la cuenta: lo borra y devuelve cómo ponerlo de nuevo, por si al final no había que borrarlo. Lo dice a las
 * demás pestañas, para que un «Deshacer» que siga a la vista no lo traiga de vuelta.
 */
export function apartarElCvGuardado(): () => void {
  try {
    const suyo = localStorage.getItem(CLAVE_DEL_CV);
    localStorage.removeItem(CLAVE_DEL_CV);
    localStorage.setItem(AVISO_DE_OLVIDO, "");
    localStorage.removeItem(AVISO_DE_OLVIDO);
    return () => {
      try {
        if (suyo !== null && !hayCvGuardado()) localStorage.setItem(CLAVE_DEL_CV, suyo);
      } catch {
        // Ya no entra: queda borrado.
      }
    };
  } catch {
    return () => {};
  }
}

export function borrarElCvGuardado(): void {
  try {
    localStorage.removeItem(CLAVE_DEL_CV);
  } catch {
    // Un navegador que no deja guardar tampoco tiene nada que borrar.
  }
}
