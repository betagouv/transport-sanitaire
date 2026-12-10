import { JournalClient } from "./journal-client.mjs";

async function afficherLesEffectifsSansLeContenu() {
  const journal = new JournalClient(process.env.JOURNAL_READ_TOKEN);
  for await (const { entries, next } of journal.pages({ limit: 100 })) {
    const alive = entries.filter(({ event }) => event.type === "alive").length;
    process.stdout.write(
      `${JSON.stringify({ entrees: entries.length, signes_de_vie: alive, evenements_de_parcours: entries.length - alive, page_suivante: next !== null })}\n`,
    );
    return;
  }
}

afficherLesEffectifsSansLeContenu().catch((error) => {
  process.stderr.write(`${error.message}\n`);
  process.exitCode = 1;
});
