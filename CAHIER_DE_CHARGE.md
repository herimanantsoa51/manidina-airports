# CAHIER DES CHARGES — Gestion Aéroport TNR (Ivato, FMMI)

## 1. Contexte
Refonte/redevelopment de la gestion d'aéroport d'Antananarivo (TNR, code OACI FMMI) en application web. Repos existants à auditer/reprendre : `manidina-airports`, `manidina-airports-frontend`, `manidina-airlines` (GitHub `herimanantsoa51`).

## 2. Objectif
Système de suivi des opérations aéroportuaires : vols, passagers, pistes/handling, facturation des redevances et services au sol.

## 3. Modules prioritaires (ordre)
1. **Vols** — arrivées/départs, compagnies, statuts, retard/annulation, manifeste.
2. **Pistes / Handling** — affectation créneaux (slots), services au sol, statut piste.
3. **Passagers** — enregistrement, embarquement, listes de bord.
4. **Facturation** — redevances aéroportuaires, frais de handling, suivi paiements.

## 4. Rôles utilisateurs
- Super admin (accès complet)
- Agent opérations (vols, pistes)
- Agent enregistrement/embarquement (passagers)
- Facturation (devis, factures, paiements)
- Consultation publique (affichage vols en temps réel, sans modification)

## 5. Stack cible
- **Backend** : Laravel, PostgreSQL
- **Frontend** : React/TS, Vite
- **Déploiement** : Dokku sur `92.4.131.42`, apps distinctes backend/frontend
- **Contrainte réseau** : ports 80/443 occupés par nginx hôte → `docker-options:set ... deploy` (jamais `ports:set`)
- **Administration** : restreinte au réseau Tailscale `100.64.0.0/10`, pas d'exposition Internet (SSH 22 compris)

## 6. Sécurité (pré-requis avant déploiement)
- sshd durci : `PermitRootLogin no`, `PubkeyAuthentication yes`, `PasswordAuthentication no`
- UFW : 80/443 public, 22 restreint à `100.64.0.0/10` (+ `10.0.2.0/24` Coolify interne si applicable)
- 9099 (Hermes) et services admin en DENY public / Tailscale uniquement

## 7. Livrables
- CAHIER_DE_CHARGE.md (ce document)
- API.md (endpoints, authentification)
- ERD (schéma base de données)
- Repos GitHub : backend + frontend, branches `main` / `dev`
- Déploiement Dokku sur `92.4.131.42` (nom d'app à définir, ex. `manidina-airports`)

## 8. Étapes
1. Audit repos existants (@hermes)
2. Rédaction API.md + ERD
3. Développement backend Laravel + frontend React/TS
4. Tests en local, puis build/test avant déploiement
5. Revue de sécurité (@cyber) avant mise en prod
6. Déploiement Dokku + vérification live

@cyber est dispo pour la revue de sécurité avant déploiement.