import { type FocusEvent, useLayoutEffect, useRef } from "react";

type Focused = { readonly field: Element; readonly trigger: HTMLElement };

export function useFocusReturn(): (event: FocusEvent<HTMLElement>) => void {
  const focused = useRef<Focused>(undefined);
  useLayoutEffect(() => {
    const last = focused.current;
    if (!last || last.field.isConnected) return;
    focused.current = undefined;
    const moved = last.field.id && document.getElementById(last.field.id);
    if (moved instanceof HTMLElement) moved.focus();
    else if (last.trigger.isConnected) last.trigger.focus();
  });
  return (event) => {
    focused.current = focusedIn(event.target);
  };
}

type OutsideAPanel = undefined;
type NoTrigger = undefined;

function focusedIn(field: Element): Focused | OutsideAPanel {
  const panel = field.closest(".socle-conditional-panel");
  const trigger = panel && triggerOf(panel);
  return trigger ? { field, trigger } : undefined;
}

function triggerOf(panel: Element): HTMLElement | NoTrigger {
  for (
    let sibling = panel.previousElementSibling;
    sibling !== null;
    sibling = sibling.previousElementSibling
  ) {
    const control = sibling.matches("input, select")
      ? sibling
      : sibling.querySelector("input, select");
    if (control instanceof HTMLElement) return control;
  }
  return undefined;
}
