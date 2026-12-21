import csv
import re
import zipfile
from collections import Counter

from extraction import csvout, join, norm
from lxml import etree as ET


def professionnel(fiche, region, fichier, sortie):
    type_pro = fiche.find("{*}codedType")
    if type_pro is None or type_pro.get("code") not in {"10", "70"}:
        return
    modes = {v.get("code") for v in fiche.findall(".//{*}exerciceModeInUnit")}
    if modes != {"L"}:
        return
    codes = {
        v.get("code")
        for v in fiche.findall("{*}otherID")
        if re.fullmatch(r"8[0-9]{11}", v.get("code", ""))
    }
    if len(codes) == 1:
        identite = next(iter(codes))[1:]
    else:
        identite = "|".join(["ror", region, fichier, fiche.attrib["entityID"]])
    for noms in fiche.findall("{*}demographic/{*}name"):
        nom = noms.findtext("{*}commonName")
        prenom = noms.findtext("{*}forename")
        if not nom or not prenom:
            continue
        for site in fiche.findall("{*}facilities/{*}facility"):
            sortie.writerow(
                [
                    region,
                    fichier,
                    site.get("entityID"),
                    identite,
                    type_pro.get("code"),
                    nom,
                    prenom,
                ]
            )


def ror(z, dest):
    region = z.stem.split("-")[-1]
    count = Counter()
    files = []
    with (
        zipfile.ZipFile(z) as ar,
        csvout(dest / f"org{region}.csv") as os,
        csvout(dest / f"unites{region}.csv") as us,
        csvout(dest / f"professionnels{region}.csv") as ps,
        csvout(dest / f"lieux{region}.csv") as ls,
    ):
        wo, wu = csv.writer(os), csv.writer(us)
        wp, wl = csv.writer(ps), csv.writer(ls)
        for name in sorted(ar.namelist()):
            if not name.lower().endswith(".xml"):
                continue
            if name in files or ar.getinfo(name).file_size > 2_000_000_000:
                raise ValueError("Archive régionale invalide")
            files.append(name)
            org, units, svc = {}, [], set()
            with ar.open(name) as f:
                tags = [
                    "{*}" + k
                    for k in ("organization", "facility", "service", "provider")
                ]
                for _, v in ET.iterparse(
                    f,
                    events=("end",),
                    tag=tags,
                    resolve_entities=False,
                    no_network=True,
                    load_dtd=False,
                ):
                    tag = ET.QName(v).localname
                    if (
                        v.getparent() is None
                        or ET.QName(v.getparent()).localname != tag + "Directory"
                    ):
                        continue
                    key = v.get("entityID")
                    codes = {
                        x.get("codingScheme"): x.get("code")
                        for x in v.findall("{*}codedType")
                    }
                    if tag == "provider":
                        professionnel(v, region, name, wp)
                    elif tag == "organization":
                        ids = {
                            x.get("code")
                            for x in v.findall("{*}otherID")
                            if x.get("assigningAuthorityName") == "1.2.250.1.213.3.2"
                            and x.get("code")
                        }
                        cat = codes.get("1.2.250.1.213.1.6.1.8")
                        if cat and len(ids) == 1:
                            fid = next(iter(ids))
                            org[key] = fid
                            wo.writerow([region, name, fid, cat])
                    elif tag == "service":
                        if codes.get("1.2.250.1.213.3.3.12"):
                            svc.add(key)
                    elif tag == "facility" and codes.get("1.2.250.1.213.3.3.8") == "4":
                        count["unites_lues"] += 1
                        uid = next(
                            (
                                x.get("code")
                                for x in v.findall("{*}otherID")
                                if "/" in x.get("code", "")
                            ),
                            key,
                        )
                        label = v.findtext("{*}primaryName") or ""
                        a = v.find("{*}extension/{*}location/{*}address/{*}addressLine")
                        line = {} if a is None else a.attrib
                        street = join(
                            *(
                                line.get(i)
                                for i in ["buildingNumber", "streetType", "streetName"]
                            )
                        )
                        wl.writerow(
                            [
                                region,
                                name,
                                key,
                                line.get("buildingNumber"),
                                line.get("streetType"),
                                line.get("streetName"),
                                line.get("postCode"),
                                line.get("cityName"),
                            ]
                        )
                        links = [
                            (
                                o.get("entityID"),
                                {s.get("entityID") for s in o.findall("{*}service")},
                            )
                            for o in v.findall("{*}organizations/{*}organization")
                        ]
                        units.append(
                            (
                                uid,
                                label,
                                street,
                                line.get("postCode"),
                                line.get("cityName"),
                                links,
                            )
                        )
                    v.clear()
                    while v.getprevious() is not None:
                        del v.getparent()[0]
            for uid, label, street, post, city, links in units:
                sites = {org[oid] for oid, _ in links if oid in org}
                if len(sites) != 1:
                    count["hors_jointure" if not sites else "multisites_ambigus"] += 1
                    continue
                fid = next(iter(sites))
                acts = {s for oid, refs in links if oid in org for s in refs if s}
                count["liens_non_resolus"] += len(acts - svc)
                wu.writerow(
                    [
                        region,
                        name,
                        fid,
                        uid,
                        label,
                        street,
                        post,
                        city,
                        len(acts),
                        len(acts & svc),
                        norm(label),
                    ]
                )
                count["unites_avec_eg"] += 1
    if not files or not count["unites_avec_eg"]:
        raise RuntimeError(z.name)
    return dict(count, xml=files)
