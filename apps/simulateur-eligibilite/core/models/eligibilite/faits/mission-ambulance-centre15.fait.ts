import { unFait } from "../../../socle/index.ts";
import { PAS_ENCORE_ETABLI } from "./noms.constants.ts";

export const missionAmbulanceCentre15 = unFait(
  "fait_mission_ambulance_centre15",
).sinon(PAS_ENCORE_ETABLI);
