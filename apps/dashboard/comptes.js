// Gestion manuelle des comptes. Le serveur vérifie le propriétaire à chaque opération.
import { el } from "./rendu.js";
export function accessTools(api) {
  const dialog=document.querySelector("#accounts"), area=document.querySelector("#account-body");
  document.querySelector("#close-accounts").onclick=()=>dialog.close();
  dialog.addEventListener("close",()=>area.replaceChildren());
  document.querySelector("#manage").onclick=async()=>{
    dialog.showModal();
    await load();
  };
  async function load() {
    area.replaceChildren();
    try {
      const accounts=await api.call("/admin/accounts");
      if (!dialog.open) return;
      const message=el("p"); message.setAttribute("role","status");
      area.append(el("h3","Créer un accès"),formulaire(null),el("h3","Comptes autorisés"),message);
      for(const account of accounts) {
        const row=el("section");row.append(el("strong",account.email));
        if(account.proprietaire) row.append(el("small","Administrateur des accès"));
        row.append(formulaire(account));
        if(!account.proprietaire) {
          const remove=el("button","Retirer l’accès");remove.type="button";
          remove.onclick=async()=>{if(!window.confirm("Retirer immédiatement l’accès de "+account.email+" ?"))return;
            try{await api.call("/admin/accounts/"+account.id+"/revoke",{});await load()}catch(e){message.textContent=e.message}};
          row.append(remove);
        }
        area.append(row);
      }
    } catch(e) {area.textContent=e.message;}
  }
  function formulaire(account) {
    const form=el("form");let email;
    if(!account){email=champ(form,"Adresse e-mail","email");email.autocomplete="off";}
    const password=champ(form,account?"Nouveau mot de passe":"Mot de passe attribué","password");
    password.autocomplete="new-password";password.minLength=12;password.maxLength=128;
    const bouton=el("button",account?"Réinitialiser le mot de passe":"Créer le compte");form.append(bouton);
    const message=el("p");message.setAttribute("role","status");form.append(message);
    form.onsubmit=async e=>{
      e.preventDefault();bouton.disabled=true;const secret=password.value;password.value="";
      try {
        if(account) await api.call("/admin/accounts/"+account.id+"/password",{password:secret});
        else await api.call("/admin/accounts",{email:email.value,password:secret});
        if(account) message.textContent="Mot de passe réinitialisé. Les sessions précédentes sont fermées.";
        else await load();
      } catch(err){message.textContent=err.message}finally{bouton.disabled=false}
    };
    return form;
  }
}
function champ(form,label,type) {
  const l=el("label",label),input=el("input");input.type=type;input.required=true;l.append(input);form.append(l);return input;
}
