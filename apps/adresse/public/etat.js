const etat = document.getElementById("etat");

async function afficherLEtat() {
  try {
    const reponse = await fetch("/api/sante");
    etat.textContent = reponse.ok
      ? "Le serveur joint sa base de données."
      : "Le serveur ne joint pas sa base de données.";
  } catch {
    etat.textContent = "Le serveur ne répond pas.";
  }
}

afficherLEtat();
