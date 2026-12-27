/** The Teams project's teambuilder/src/guide.mjs, copied by scripts/sync-guide.ts. */
export interface GuideMatchup {
  id?: string; name: string; share: number; lead: string[]; back: string[]; win: number; margin: number;
  theirLeads?: { lead: string[]; share: number; win: number }[];
  weakLead?: { lead: string[]; share: number; win: number };
  alt?: { lead: string[]; back: string[]; win: number };
}
export interface TeamGuide {
  style: string;
  plan: string[];
  pokemon: { species: string; name: string; item: string; role: string; where: string; tips: string[]; beats: string[]; fears: string[] }[];
  speeds: { name: string; speed: number; how: string; under?: string[] }[];
  rules: string[];
  matchups: (GuideMatchup & { tip: string })[];
}
export function teamGuide(o: {
  team: any[]; dex: any; matchups?: GuideMatchup[]; opponents?: { id?: string; name: string; share: number; team: any[] }[];
  damage?: ((attacker: any, defender: any, move: string) => [number, number]) | null;
}): TeamGuide;
