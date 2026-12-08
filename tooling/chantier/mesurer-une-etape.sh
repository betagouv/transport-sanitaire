#!/bin/sh
# Ajoute la mesure d'une étape de chantier à tmp/mesures/<ticket>.jsonl, dans le
# checkout principal. Les champs sont ceux de
# docs/knowledge/contributing/mener-un-chantier.md, section « Les mesures ».
# La durée, le modèle et les tokens viennent de la session OpenCode de l'étape :
# seuls comptent ses messages créés depuis <début>.
#
# Usage : mesurer-une-etape.sh <session> <début en ms> <ticket> <chemin> <étape> <rôle> <tour> <bloquants>

set -eu

if [ "$#" -ne 8 ]; then
  echo "usage : mesurer-une-etape.sh <session> <début en ms> <ticket> <chemin> <étape> <rôle> <tour> <bloquants>" >&2
  exit 2
fi

session=$1 debut=$2 ticket=$3 chemin=$4 etape=$5 role=$6 tour=$7 bloquants=$8

identifiant=$(printf '%s' "$ticket" | grep -oE '[0-9a-f]{32}' | tail -n 1 || true)
if [ -z "$identifiant" ]; then
  echo "mesurer-une-etape.sh : pas d'identifiant de page Notion dans « $ticket »" >&2
  exit 1
fi

racine=$(git worktree list --porcelain | sed -n '1s/^worktree //p')
mkdir -p "$racine/tmp/mesures"

export=$(mktemp)
trap 'rm -f "$export"' EXIT
opencode session export "$session" > "$export"

jq -c \
  --argjson debut "$debut" --arg ticket "$ticket" --arg chemin "$chemin" \
  --arg etape "$etape" --arg role "$role" --argjson tour "$tour" \
  --argjson bloquants "$bloquants" '
  [.messages[] | select(.type == "assistant" and .time.created >= $debut)] as $messages
  | if ($messages | length) == 0 then error("aucun message depuis le début donné") else . end
  | $messages[-1].model as $modele
  | {
      ticket: $ticket,
      chemin: $chemin,
      etape: $etape,
      role: $role,
      tour: $tour,
      modele: ([$modele.providerID + "/" + $modele.id, $modele.variant] | map(select(. != null)) | join("#")),
      debut: ($messages[0].time.created / 1000 | floor | todate),
      fin: ($messages[-1].time.completed / 1000 | floor | todate),
      duree_s: (($messages[-1].time.completed - $messages[0].time.created) / 1000 | round),
      bloquants: $bloquants,
      tokens: {
        entree: ([$messages[].tokens.input] | add),
        sortie: ([$messages[].tokens.output] | add),
        raisonnement: ([$messages[].tokens.reasoning] | add),
        cache_lu: ([$messages[].tokens.cache.read] | add),
        cache_ecrit: ([$messages[].tokens.cache.write] | add)
      }
    }' "$export" >> "$racine/tmp/mesures/$identifiant.jsonl"

tail -n 1 "$racine/tmp/mesures/$identifiant.jsonl"
