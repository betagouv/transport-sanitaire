export function perimetreValide(p, f) {
  const date = (v) =>
    typeof v === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(v) &&
    Number.isFinite(Date.parse(v)) &&
    new Date(v).toISOString().slice(0, 10) === v;
  return (
    p?.timezone === "Europe/Paris" &&
    date(p.from) &&
    date(p.to) &&
    p.from <= p.to &&
    f &&
    ["service_ids", "establishment_ids", "version_ids"].every(
      (k) => Array.isArray(f[k]) && f[k].every((v) => typeof v === "string"),
    ) &&
    (f.service_keys === undefined ||
      (Array.isArray(f.service_keys) &&
        f.service_keys.every((v) => typeof v === "string"))) &&
    (!f.intention ||
      ["all", "eligibility", "eligibility_document", "unknown"].includes(
        f.intention,
      ))
  );
}
export function requeteValide(q, cap) {
  if (!filtresValides(q.local_filters ?? {}, cap)) return false;
  if (
    q.metric_ids &&
    (!Array.isArray(q.metric_ids) ||
      q.metric_id ||
      q.metric_ids.some((id) => !cap.metric_ids.includes(id)))
  )
    return false;
  if (q.metric_id && !cap.metric_ids.includes(q.metric_id)) return false;
  if (
    (q.grain && !cap.grains.includes(q.grain)) ||
    (q.measure && !cap.measures.includes(q.measure))
  )
    return false;
  if (
    q.sort &&
    (!Array.isArray(q.sort) ||
      q.sort.some(
        (v) =>
          !v ||
          typeof v.key !== "string" ||
          !["asc", "desc"].includes(v.direction),
      ))
  )
    return false;
  return true;
}
function filtresValides(local, cap) {
  if (
    typeof local !== "object" ||
    Array.isArray(local) ||
    Object.keys(local).some((k) => !cap.local_filter_keys.includes(k))
  )
    return false;
  for (const [key, val] of Object.entries(local)) {
    if (
      key.endsWith("_ids") &&
      (!Array.isArray(val) || val.some((v) => typeof v !== "string"))
    )
      return false;
    if (key === "threshold" && (!Number.isSafeInteger(val) || val < 1))
      return false;
  }
  return true;
}
