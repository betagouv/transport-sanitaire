import { type RefObject, useEffect, useRef } from "react";
import type { Simulation } from "../../../core/socle/simulation";
import { PositionInTheAddressService } from "../questionnaire";

export function useFollowTheAddress(
  simulation: Simulation,
  onChange: (simulation: Simulation) => void,
): void {
  const current = useRef({ simulation, onChange });
  current.current = { simulation, onChange };
  const mounted = useRef(false);

  useEffect(() => {
    const hash = PositionInTheAddressService.hashOf(simulation.position);
    const first = !mounted.current;
    mounted.current = true;
    if (window.location.hash === hash) return;
    if (first) window.history.replaceState(null, "", hash);
    else window.history.pushState(null, "", hash);
  }, [simulation]);

  useEffect(() => {
    const onMove = () => followTheHistory(current);
    window.addEventListener("popstate", onMove);
    window.addEventListener("hashchange", onMove);
    return () => {
      window.removeEventListener("popstate", onMove);
      window.removeEventListener("hashchange", onMove);
    };
  }, []);
}

type Current = {
  simulation: Simulation;
  onChange: (simulation: Simulation) => void;
};

function followTheHistory(current: RefObject<Current>) {
  const { simulation, onChange } = current.current;
  const { hash } = window.location;
  if (hash === PositionInTheAddressService.hashOf(simulation.position)) return;
  const position = PositionInTheAddressService.positionIn(hash);
  const moved = position && simulation.moveTo(position);
  if (moved) onChange(moved);
  else
    window.history.replaceState(
      null,
      "",
      PositionInTheAddressService.hashOf(simulation.position),
    );
}
