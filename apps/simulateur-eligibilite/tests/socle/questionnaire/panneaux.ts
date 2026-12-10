export function declencheurDe(element: Element): Element | undefined {
  const panneau = element.closest(".socle-conditional-panel");
  for (
    let avant = panneau?.previousElementSibling;
    avant;
    avant = avant.previousElementSibling
  ) {
    const champ = avant.matches("input, select")
      ? avant
      : avant.querySelector("input, select");
    if (champ) return champ;
  }
  return undefined;
}
