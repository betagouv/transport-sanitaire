import { JourneyPosition } from "../../../core/socle/simulation";

type NotAPosition = undefined;

export class PositionInTheAddressService {
  static hashOf({ step, returnTo }: JourneyPosition): string {
    const hash = `#/etape/${step}`;
    return returnTo === undefined ? hash : `${hash}?retour=${returnTo}`;
  }

  static positionIn(hash: string): JourneyPosition | NotAPosition {
    const lue = PositionInTheAddressService.#HASH.exec(hash);
    if (!lue) return undefined;
    const [, step, returnTo] = lue;
    if (returnTo === undefined) return new JourneyPosition(Number(step));
    return new JourneyPosition(Number(step), Number(returnTo));
  }

  static readonly #HASH =
    /^#\/etape\/([1-9]\d{0,3})(?:\?retour=([1-9]\d{0,3}))?$/;
}
