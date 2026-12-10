import { resolveObjectURL } from "node:buffer";

type Telechargement = { nom: string; contenu: () => Promise<Uint8Array> };

export function ecouterLesTelechargements() {
  const telechargements: Telechargement[] = [];
  const surClic = (event: Event) => {
    const lien = event.target;
    if (!(lien instanceof HTMLAnchorElement) || !lien.download) return;
    event.preventDefault();
    const blob = resolveObjectURL(lien.href);
    if (!blob) throw new Error(`Aucun blob derrière ${lien.href}.`);
    telechargements.push({
      nom: lien.download,
      contenu: async () => new Uint8Array(await blob.arrayBuffer()),
    });
  };
  document.addEventListener("click", surClic, true);
  return {
    telechargements,
    arreter: () => document.removeEventListener("click", surClic, true),
  };
}
