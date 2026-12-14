# SmartSorter (Triou)

Application web mobile (PWA) d'aide au tri sélectif. L'utilisateur photographie un déchet ou scanne son code-barres depuis son téléphone pour connaître en moins de 3 secondes la filière adaptée et localiser les points de collecte à proximité.

---

## Voie thématique : problème ciblé et mesure d'efficacité

**Problème ciblé :** Au quotidien, les erreurs de tri surviennent surtout au moment de jeter un emballage ambigu (pot de yaourt, carton gras, emballage multi-matériaux) ou un déchet spécifique (pile, ampoule, verre, petit appareil électronique). Cette hésitation entraîne soit la contamination du bac jaune — ce qui provoque le refus de lots entiers en centre de tri — soit l'abandon de matières valorisables dans les ordures ménagères.

**Mesure d'efficacité :** SmartSorter lève ce doute directement devant la poubelle en donnant la consigne en moins de 3 secondes. L'efficacité du système s'évalue selon quatre critères concrets :
1. **Précision d'affectation au bon bac**, mesurée sur un lot de test d'objets courants et d'emballages ambigus couvrant les six filières.
2. **Taux d'évitement des erreurs contaminantes**, calculé sur la proportion de déchets à risque (piles, verre, cartons souillés, mouchoirs) correctement écartés du bac jaune.
3. **Orientation terrain**, suivie via les validations utilisateur et les ouvertures d'itinéraires vers les déchèteries et points de collecte dédiés.
4. **Temps de réponse mobile**, mesuré entre la prise de photo sur smartphone et l'affichage du résultat (< 3 s).

---

## Fonctionnement

- **Reconnaissance photo (< 3 s) :** Prise de photo depuis le navigateur mobile, identification de l'objet, de sa matière et de son état (propre, souillé, cassé) et affichage de la filière correspondante avec un rappel du geste à effectuer :
  - **Bac Jaune :** bouteilles et flacons plastiques, pots, barquettes, canettes, boîtes de conserve, briques alimentaires, cartons propres, papiers.
  - **Borne à verre :** bouteilles, bocaux et pots en verre (sans bouchon ni couvercle).
  - **Compost / Bac marron :** épluchures, marc de café, sachets de thé en papier, coquilles d'œufs, restes végétaux.
  - **Ordures ménagères (Bac Gris) :** mouchoirs et essuie-tout souillés, cartons gras, paquets de chips complexes, vaisselle cassée.
  - **Points de collecte dédiés :** piles, ampoules, médicaments périmés, textiles, cartouches d'encre, petits câbles.
  - **Déchèterie :** appareils électroniques et électroménagers, peinture, solvants, gravats, encombrants.
- **Scan de code-barres et recherche manuelle :** Lecture du code-barres via la caméra et interrogation d'Open Food Facts pour détailler le tri par élément d'emballage, complétée par une recherche textuelle.
- **Carte des points de collecte :** Géolocalisation de l'utilisateur et affichage des déchèteries et bornes à proximité (données OpenStreetMap / Overpass) avec horaires et lien d'itinéraire.
- **Historique et suivi local :** Enregistrement des scans uniquement dans le `localStorage` du navigateur, sans compte utilisateur ni stockage d'images sur un serveur.

---

## Architecture technique

Le projet est séparé en un frontend React/Vite léger et un backend Python :

```text
smartsorter/
├── backend/
│   ├── main.py                 # API : réception des scans, appel au modèle de vision et règles de tri
│   ├── rules.json              # Consignes de tri, mots-clés et conseils associés par filière
│   ├── requirements.txt        # Dépendances Python
│   └── scripts/
│       ├── batch_test.py       # Tests automatisés sur un ensemble d'objets
│       ├── test_overpass.py    # Vérification des requêtes OpenStreetMap / Overpass
│       ├── test_geoapify.py    # Vérification des calculs géographiques
│       ├── test_tags.py        # Contrôle de cohérence de rules.json
│       └── warm_cache.py       # Pré-chargement du cache géographique
└── frontend/
    ├── index.html              # Point d'entrée PWA
    ├── package.json            # Dépendances React, Vite et Tailwind CSS
    ├── vite.config.js          # Configuration Vite
    └── src/
        ├── App.jsx             # Navigation principale (Scanner, Carte, Historique, Impact)
        ├── index.css           # Styles mobiles et repères visuels des bacs
        ├── components/         # Composants d'interface (Scanner, ResultCard, CollectionPoints, Impact, TextSearch, BinIcon)
        └── lib/
            ├── api.js          # Communication avec le backend
            ├── image.js        # Redimensionnement (400 px max) et compression JPEG côté client
            ├── collecte.js     # Gestion de la carte et des points de collecte
            └── stats.js        # Historique et compteurs locaux
```

### Choix d'implémentation

- **Compression côté client (`image.js`) :** Avant l'envoi au serveur, la photo capturée est redimensionnée sur un `<canvas>` à `400 px` de largeur maximale et compressée en JPEG. Le fichier ne pèse que quelques dizaines de Ko, ce qui maintient le temps de réponse total sous les 3 secondes sur réseau mobile.
- **Séparation reconnaissance / règles (`rules.json`) :** Le modèle multimodal (`GPT-4o mini`) identifie l'objet et son état, tandis que `rules.json` détermine le bac et la consigne. Les règles peuvent être modifiées sans toucher au code d'analyse.
- **Hébergement HTTPS :** Déployé sur Render en HTTPS, condition requise par les navigateurs mobiles pour autoriser l'accès à la caméra et au GPS.

---

## Installation en local

### Prérequis

- Node.js 18+ et npm
- Python 3.10+
- Une clé API OpenAI

### 1. Backend

```bash
cd backend
python -m venv venv
# Linux / macOS : source venv/bin/activate
# Windows : venv\Scripts\activate
pip install -r requirements.txt
```

Créer un fichier `.env` dans `backend/` :

```env
OPENAI_API_KEY=votre_cle_api
```

Lancer le serveur :

```bash
uvicorn main:app --reload --port 8000
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

L'application est ensuite accessible sur `http://localhost:5173`.

---

## Limites actuelles

- **Variations locales :** Les consignes intégrées suivent le cadre national français harmonisé, alors que certaines communes appliquent encore des règles spécifiques.
- **Démarrage à froid :** Sur l'offre gratuite de Render, le serveur se met en veille après une période d'inactivité ; le premier scan après une pause prend quelques secondes de réveil avant de revenir sous les 3 secondes.
- **Connexion réseau :** L'analyse photo nécessite un accès internet actif.

---

## Prochaines étapes

1. **Règles automatiques par commune :** Utiliser la position GPS et les bases ouvertes des collectivités (ADEME) pour charger les consignes exactes de la ville de l'utilisateur.
2. **Mode hors-ligne de secours :** Embarquer un petit modèle de classification dans le navigateur (via `Transformers.js`) pour continuer à trier les emballages courants dans les locaux poubelles sans réseau.
3. **Orientation vers le réemploi :** Proposer en priorité les ressourceries, ateliers de réparation et boîtes à dons à proximité lorsqu'un objet photographié est réutilisable.
4. **Suivi quantitatif :** Estimer le poids de matières détournées et l'équivalent $\text{CO}_2$ évité à partir de l'historique local.
