export type Segment = {
  readonly cle: number;
  readonly texte: string;
  readonly gras: boolean;
  readonly lien?: string;
};

export class SegmentsDuTexte {
  static de(texte: string): readonly Segment[] {
    const segments: Segment[] = [];
    let debut = 0;
    for (const lien of texte.matchAll(LIEN)) {
      segments.push(...enGras(texte.slice(debut, lien.index), debut));
      segments.push({
        cle: lien.index,
        texte: lien[1] ?? "",
        gras: false,
        lien: lien[2] ?? "",
      });
      debut = lien.index + lien[0].length;
    }
    return [...segments, ...enGras(texte.slice(debut), debut)];
  }
}

const LIEN = /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g;

function enGras(texte: string, depart = 0): readonly Segment[] {
  let debut = depart;
  return texte
    .split("**")
    .map((morceau, rang) => {
      const segment = { cle: debut, gras: rang % 2 === 1, texte: morceau };
      debut += morceau.length + 2;
      return segment;
    })
    .filter(({ texte: morceau }) => morceau !== "");
}
