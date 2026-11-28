<a id="top"></a>

# [旅プランナー - Tabi Planner](https://fayhild.github.io/tabi-planner/)

> **« Complexifier est simple, simplifier est complexe. »** / **"Making things complex is easy; making them simple is hard."**  
> Un *second cerveau* géographique et minimaliste pour préparer, vivre et prolonger ses voyages au Japon, loin du surtourisme et de l'*AI slop*.

![Next.js](https://img.shields.io/badge/Next.js-App_Router-black?style=flat-square&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-Washi_&_Sumi-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-3D_Scenes-000000?style=flat-square&logo=threedotjs)
![Local-First](https://img.shields.io/badge/Storage-IndexedDB_Local--First-C53D43?style=flat-square)
![i18n](https://img.shields.io/badge/Langues-FR_%7C_EN_%7C_JP-475569?style=flat-square)
![License: Non-Commercial](https://img.shields.io/badge/License-Non--Commercial-C53D43?style=flat-square)

🌐 **Langue / Language :** [🇫🇷 Français](#francais) · [🇬🇧 English](#english)

---

<a id="francais"></a>

## 🇫🇷 Version Française

### 1. Genèse & Philosophie

**Tabi Planner** (`旅プランナー`) est né d'un besoin très concret : arrêter d'éparpiller mes idées de lieux au Japon dans des notes volantes impossibles à recouper une fois sur place. J'ai conçu cet outil avant tout pour moi et ma façon de structurer l'information : ranger chaque chose dans la bonne boîte (*hako* - 箱), avec de l'air autour (*ma* - 間).

Une première version fonctionnelle a vu le jour en une soirée. Mais à force de poncer les détails, d'ajouter des nuances géographiques et d'expérimenter sur l'interface, le développement s'est étalé sur **un mois de travail quasi quotidien** (brainstorming, implémentation, chasse aux bugs). Le résultat allant bien au-delà de ce que j'avais imaginé au départ, il aurait été dommage de le garder uniquement pour moi.

#### Contre l'*AI slop* et les usines à gaz
À l'heure où le web se remplit d'applications générées à la chaîne, surchargées de boutons et de fonctionnalités gadget, Tabi Planner prend le contrepied : **le strict minimum, mais pensé au millimètre**. Il n'y a rien de superflu : chaque élément présent à l'écran a une utilité réelle.

#### Un outil anti-sourtourisme conçu pour apprendre le Japon
Le but de Tabi Planner **n'est pas** de fournir une base de données pré-remplie des spots Instagram les plus bondés du Japon. Le jeu de données de base est volontairement minimaliste, et j'invite chaque utilisateur à ne pas s'y limiter :

- **Inciter à la recherche personnelle :** Pour ajouter un point d'intérêt (POI), il faut renseigner sa région, sa préfecture (`都道府県`) et sa ville (`市町村`) ou son arrondissement (`特別区`) et son quartier (`町丁`) à Tokyo. Cet effort volontaire oblige à situer chaque lieu géographiquement et pousse à découvrir des endroits que l'on n'aurait jamais trouvés autrement.
- **Un second cerveau tout-en-un :** Centraliser ses repérages, relier les lieux entre eux et garder une trace cohérente **avant, pendant et après** le voyage.

---

### 2. Une même base géographique, trois angles de lecture

Toute l'application repose sur un découpage administratif rigoureux allant jusqu'à **six niveaux de précision** :

- **Standard :** `Japon (日本)` → `Régions (地方)` → `Préfectures (都道府県)` → `Villes (市町村)` → `Points d'intérêt (名所)`
- **Spécificité Tokyo :** `Japon (日本)` → `Régions (地方)` → `Tokyo (東京都)` → `Arrondissements spéciaux (特別区 · 23 ku)` → `Quartiers (町丁)` → `Points d'intérêt (名所)`

Cette architecture se décline à travers **trois onglets complémentaires** :

#### I. Explorateur (`階層` - Vue hiérarchique)
- Organisation arborescente claire permettant de classer et filtrer ses lieux selon leur **catégorie** (*Temple/Sanctuaire, Restaurant, Parc, Shopping, Musée, Onsen, Point de vue, Autre*), leur **statut** (*À visiter* / *Déjà visité* / *Coup de coeur*) et leur **priorité**.
- **Mode Focus (masquage sélectif) :** Possibilité de masquer entièrement certaines régions, préfectures, villes ou arrondissements pour épurer l'espace de travail. *Exemple : si je prépare un séjour uniquement dans le Kansai, je peux, en un clic, masquer Tokyo et Chūgoku pour ne pas être parasité visuellement.*
- **Pont direct vers la carte :** Localisation instantanée de n'importe quel nœud géographique ou POI sur la carte interactive.

#### II. Carte interactive (`地図` - Lecture spatiale)
- **Mode Catégories :** Visualisation directe des POIs avec filtrage multicritère (catégorie, statut, priorité).
- **Mode Géographie :** Découpage interactif des 8 régions, des **47 préfectures** et des **23 arrondissements spéciaux de Tokyo**, accompagné d'un fil d'Ariane cliquable et d'une légende dynamique.
- **Trois fonds de carte :** Vectoriel minimaliste (adapté au thème clair/sombre), OpenStreetMap et Satellite.

#### III. Itinéraires (`旅程` - Chronologie modulable)
- **Découpage 100 % modulable :** Création d'itinéraires multi-jours, duplication, périmètre régional verrouillable et réorganisation fluide par drag and drop (déplacement des journées et des étapes d'un jour à l'autre, ajout de notes dédiées à chaque étape).
- **Carte d'itinéraire & Frise chronologique :** Visualisation des étapes reliées par des courbes de Bézier directionnelles, distinction entre trajets intra-journée (couleur par jour) et liaisons inter-jours (pointillés), et **Mode Fantôme (*Ghost Mode*)** permettant d'isoler une seule journée sur la carte tout en conservant le reste du voyage en filigrane.

#### Confort & Sobriété
- **Double thème inspiré du papier et de l'encre :** Mode clair **Washi Day** (`#FBF7F0`) et mode sombre **Sumi Night** (`#121721`).
- **Multilingue natif :** Interface et données disponibles en **Français (`FR`)**, **Anglais (`EN`)** et **Japonais (`JP`)**.
- **100 % Local-First :** Toutes les données sont stockées localement dans le navigateur via **IndexedDB**.

---

### 3. Les 7 Landing Pages : une ode aux ambiances du Japon

Avec l'arrivée de l'IA, je pensais ne plus jamais avoir à toucher au front-end, et encore moins à dessiner des landing pages. Contre toute attente, j'ai retrouvé cette addiction d'il y a quelques années pour la recherche de la simplicité et du minimalisme juste. L'IA m'a permis de combler mes lacunes en UX/UI et en 3D pour décupler ma créativité et donner vie à des scènes que je n'aurais jamais pu réaliser seul.

**Pourquoi 7 variantes ?** Parce que je n'arrivais pas à trancher et qu'à force d'expérimenter, plusieurs résultats étaient trop réussis pour finir à la poubelle. J'ai donc décidé de **toutes les conserver** : un dé pondéré en bas à gauche de l'écran permet de basculer d'une ambiance à l'autre (et un clic sur le logo dans l'application ramène à tout moment sur l'accueil).

- **Ancrage dans le réel :** Tous les lieux qui ont inspiré ces scènes sont **réellement référencés en tant que POIs** dans l'application, offrant une autre manière de les découvrir avant même d'ouvrir la carte.
- **Ambiances sonores dédiées (5 / 7) :** Parce qu'un paysage japonais s'écoute autant qu'il se regarde, 5 des 7 landing pages intègrent un paysage sonore génératif (Web Audio API) qui évolue entre le **mode Jour** et le **mode Nuit**.

| Variante | Scène & Inspiration | Rendu | Audio (Jour / Nuit) | Notes de création |
| :--- | :--- | :---: | :---: | :--- |
| **`variant-2`** | **Jardin Zen 2D** *(Karesansui & Étang)* | SVG animé | Oui | **La plus fidèle à l'esprit du site.** Minimalisme pur : nuages *nyūdōgumo*, *shishi-odoshi* synchronisé au son (`カコン`), carpes *koï*, lanterne *tōrō* éclairant l'étang sous la pleine lune (*mangetsu*), *fūrin* interactif et *semishigure* (蝉時雨 : littéralement « pluie de cigales », dédicace à *Ao no Sumika* de Tatsuya Kitani). |
| **`variant-1`** | **Branche de Sakura** *(Calligraphie)* | SVG & CSS | - | **La plus audacieuse.** Une branche de cerisier traverse la page sur toute sa largeur et laisse tomber ses pétales sur le hero, accompagnée d'une calligraphie verticale (*tategaki*). |
| **`variant-6`** | **Shirahige-jinja** *(Lac Biwa, Shiga)* | 3D (Three.js) | Oui | **Celle dont je suis le plus fier.** Une atmosphère mystérieuse aussi saisissante de jour que de nuit, portée par une grande sobriété visuelle tout en restant légère sous Three.js. |
| **`variant-7`** | **Passage à niveau - Kamakurakōkō-mae** *(Ligne Enoden)* | 3D (Three.js) | Oui | **La plus complexe et la plus longue à concevoir.** Clin d'œil aux *fumikiri* omniprésents au Japon et dans l'animation (*Slam Dunk*, *5 Centimeters per Second*, *Your Lie in April*). Une densité de détails complexe, sans pour autant faire chuter les performances. |
| **`variant-5`** | **Pagode Chureito** *(Fujiyoshida, Yamanashi)* | 3D (Three.js) | - | **Le panorama iconique face au Mont Fuji.** Le mode nuit est splendide, mais c'est aussi la scène la plus lourde de l'application malgré mes nombreuses passes d'optimisation. |
| **`variant-3`** | **Jardin Zen 3D** | 3D (Three.js) | Oui | Transposition en volume et profondeur de l'univers du jardin japonais. |
| **`variant-4`** | **Rivière Meguro** *(Nakameguro, Tokyo)* | 3D (Three.js) | Oui | **La plus difficile à reproduire.** Un peu déçu du rendu final par rapport à l'ambiance réelle des cerisiers surplombant le canal, mais je tenais à l'inclure malgré tout. |

#### Aperçus 3D vs Photos d'inspiration

> *Les lieux ci-dessous sont disponibles directement dans la base de départ de Tabi Planner.*

##### Shirahige-jinja - Lac Biwa (`variant-6`)
| Rendu 3D dans Tabi Planner | Photo d'inspiration |
| :---: | :---: |
| ![Rendu 3D Shirahige-jinja](./docs/screenshots/variant-6-shirahige.png) | ![Inspiration Shirahige-jinja](./docs/inspirations/shirahige-jinja.jpg) |

##### Passage à niveau Kamakurakōkō-mae - Ligne Enoden (`variant-7`)
| Rendu 3D dans Tabi Planner | Photo d'inspiration |
| :---: | :---: |
| ![Rendu 3D Passage à niveau Enoden](./docs/screenshots/variant-7-enoden.png) | ![Inspiration Kamakurakōkō-mae](./docs/inspirations/kamakurakokomae.webp) |

##### Pagode Chureito - Fujiyoshida (`variant-5`)
| Rendu 3D dans Tabi Planner | Photo d'inspiration |
| :---: | :---: |
| ![Rendu 3D Pagode Chureito](./docs/screenshots/variant-5-chureito.png) | ![Inspiration Pagode Chureito](./docs/inspirations/chureito-pagoda.jpg) |

##### Rivière Meguro - Tokyo (`variant-4`)
| Rendu 3D dans Tabi Planner | Photo d'inspiration |
| :---: | :---: |
| ![Rendu 3D Rivière Meguro](./docs/screenshots/variant-4-meguro.png) | ![Inspiration Rivière Meguro](./docs/inspirations/meguro-river.jpg) |

---

### 4. Stack Technique

- **Framework & Langage :** Next.js (App Router), React, TypeScript
- **Styles & Typographie :** Tailwind CSS, variables CSS natives (`light-dark()`, palettes *Washi* & *Sumi*), polices `Geist`, `Geist Mono` et `Noto Sans JP`, icônes `Lucide React`
- **Gestion d'état & Persistance :** Zustand (stores découpés par domaine : géographie, itinéraires, thème, langue) + **Dexie.js / IndexedDB** (stockage local persistant)
- **Cartographie & Interactions :** Leaflet & React-Leaflet (panes personnalisés, courbes de Bézier, GeoJSON administratif), `@dnd-kit` (drag and drop multi-conteneurs)
- **3D & Audio procédural :** Three.js & Web Audio API (synthèse sonore temps réel synchronisée aux animations)

---

### 5. Méthode de développement : Spec-Driven Development (SDD) & IA

Ce projet a été développé en appliquant une approche **Spec-Driven Development (SDD)** plutôt que du *vibe coding*.

#### SDD vs Vibe Coding
- **Le *Vibe Coding*** consiste à enchaîner les prompts à l'intuition en demandant directement du code, au risque d'empiler des patchs incohérents, de perdre le contrôle de l'architecture et d'aboutir à une dette technique impossible à maintenir.
- **Le *Spec-Driven Development (SDD)*** impose de poser d'abord les spécifications claires avant toute génération de code : modèle de données géographique, règles de hiérarchie (notamment l'exception des 23 arrondissements de Tokyo), comportement des filtres, gestion du masquage en cascade et contraintes de performance. L'IA exécute ensuite sur des rails précis.

#### Outillage & Retour d'expérience
- **Modèle & Environnement :** Développé exclusivement avec **Gemini Hydrogen**, majoritairement directement depuis l'interface web, et ponctuellement sous **Antigravity** combiné à **Swarm** et des plugins comme **Modern Web Guidance**.
- **La réalité d'un abonnement gratuit :** Bien que ce modèle soit un véritable *game changer*, parvenir à ce niveau de finition avec un **abonnement gratuit** a demandé beaucoup de discipline (découpage strict du contexte, gestion des quotas, itérations précises). Un abonnement payant aurait permis d'aboutir à ce résultat bien plus vite, en particulier sur les scènes 3D, où l'accès à des outils comme le **MCP de Blender** aurait considérablement simplifié la modélisation et l'optimisation des scènes.

---
---

<a id="english"></a>

## 🇬🇧 English Version

[↑ Back to top](#top) · [🇫🇷 Version française](#francais)

### 1. Genesis & Philosophy

**Tabi Planner** (`旅プランナー`) was born out of a very practical need: stopping my Japan trip ideas from scattering across random notes I could never cross-reference once on the ground. I built this tool first and foremost for myself and the way I structure information: putting each thing in the right box (*hako* - 箱), with breathing room around it (*ma* - 間).

A first working version came together in a single evening. But as I kept polishing the details, adding geographic nuances, and experimenting with the UI, development stretched into **a month of near-daily work** (brainstorming, building, bug hunting). Since the result went far beyond what I had originally pictured, it felt like a waste to keep it just for myself.

#### Against *AI slop* and bloated software
At a time when the web is filling up with mass-generated apps overloaded with buttons and gimmicky features, Tabi Planner takes the opposite stance: **the bare minimum, crafted down to the millimeter**. Nothing is superfluous: every element on screen serves a real purpose.

#### An anti-overtourism tool designed to learn Japan
Tabi Planner is **not** meant to provide a pre-filled database of Japan's most overcrowded Instagram spots. The starter dataset is intentionally minimalist, and I encourage every user to go beyond it:

- **Encouraging personal research:** Adding a point of interest (POI) requires filling in its region, prefecture (`都道府県`), and municipality (`市町村`), or its special ward (`特別区`) and neighborhood (`町丁`) in Tokyo. This intentional step forces you to place every spot geographically and pushes you to uncover places you would never have found otherwise.
- **An all-in-one second brain:** Centralize your scouting, connect places together, and keep a coherent record **before, during, and after** your trip.

---

### 2. One Geographic Backbone, Three Ways to Read It

The entire app rests on a rigorous administrative hierarchy going down to **six levels of precision**:

- **Standard:** `Japan (日本)` → `Regions (地方)` → `Prefectures (都道府県)` → `Municipalities (市町村)` → `Points of Interest (名所)`
- **Tokyo Specificity:** `Japan (日本)` → `Regions (地方)` → `Tokyo (東京都)` → `Special Wards (特別区 · 23 ku)` → `Neighborhoods (町丁)` → `Points of Interest (名所)`

This architecture unfolds across **three complementary tabs**:

#### I. Explorer (`階層` - Hierarchical View)
- A clean tree view to organize and filter places by **category** (*Temple/Shrine, Restaurant, Park, Shopping, Museum, Onsen, Viewpoint, Other*), **status** (*To visit* / *Visited* / *Favorites*), and **priority**.
- **Focus Mode (selective hiding):** Hide entire regions, prefectures, municipalities, or wards to declutter your workspace. *Example: if I am planning a trip focused solely on Kansai, I can hide Tokyo and Chūgoku in one click to avoid visual noise.*
- **Direct bridge to the map:** Instantly locate any geographic node or POI on the interactive map.

#### II. Interactive Map (`地図` - Spatial View)
- **Categories Mode:** Direct visualization of POIs with multi-criteria filtering (category, status, priority).
- **Geography Mode:** Interactive boundaries for all 8 regions, **47 prefectures**, and **23 Tokyo special wards**, paired with a clickable breadcrumb trail and a dynamic legend.
- **Three base maps:** Minimalist vector (adapts to light/dark theme), OpenStreetMap, and Satellite.

#### III. Itineraries (`旅程` - Modular Timeline)
- **100% modular planning:** Create multi-day itineraries, duplicate trips, lock a regional scope, and reorganize seamlessly via drag and drop (moving days and stops from one day to another, with dedicated notes per stop).
- **Itinerary Map & Timeline:** Visualize stops connected by directional Bézier curves, distinguishing intra-day routes (color-coded by day) from inter-day links (dashed lines), plus a **Ghost Mode** to isolate a single day on the map while keeping the rest of the trip visible in the background.

#### Comfort & Restraint
- **Dual theme inspired by paper and ink:** **Washi Day** light mode (`#FBF7F0`) and **Sumi Night** dark mode (`#121721`).
- **Natively multilingual:** UI and data available in **French (`FR`)**, **English (`EN`)**, and **Japanese (`JP`)**.
- **100% Local-First:** All data is stored locally in your browser via **IndexedDB**.

---

### 3. The 7 Landing Pages: An Ode to Japan's Atmospheres

With the rise of AI, I thought I would never have to touch front-end work again, let alone design landing pages. Against all odds, I rediscovered an old obsession with simplicity and stripped-back minimalism. AI helped bridge my gaps in UX/UI and 3D, multiplying my creativity and bringing to life scenes I could never have built on my own.

**Why 7 variants?** Because I couldn't settle on just one, and through experimentation, several results turned out too good to throw away. So I decided to **keep all of them**: a weighted die in the bottom-left corner lets you switch between atmospheres (and clicking the logo inside the app brings you back home anytime).

- **Rooted in real places:** Every location that inspired these scenes is **actually included as a POI** in the app, offering another way to discover them before even opening the map.
- **Dedicated soundscapes (5 / 7):** Because a Japanese landscape is meant to be heard as much as seen, 5 of the 7 landing pages feature a generative soundscape (Web Audio API) that shifts between **Day mode** and **Night mode**.

| Variant | Scene & Inspiration | Rendering | Audio (Day / Night) | Creator's Notes |
| :--- | :--- | :---: | :---: | :--- |
| **`variant-2`** | **2D Zen Garden** *(Karesansui & Pond)* | Animated SVG | Yes | **Most faithful to the spirit of the site.** Pure minimalism: *nyūdōgumo* clouds, sound-synced *shishi-odoshi* (`カコン`), *koi* carp, *tōrō* lantern illuminating the pond under a full moon (*mangetsu*), interactive *fūrin*, and *semishigure* (蝉時雨: literally "cicada shower", a nod to *Ao no Sumika* by Tatsuya Kitani). |
| **`variant-1`** | **Sakura Branch** *(Calligraphy)* | SVG & CSS | - | **The boldest layout.** A cherry blossom branch stretches across the entire viewport and sheds petals over the hero, paired with vertical calligraphy (*tategaki*). |
| **`variant-6`** | **Shirahige-jinja** *(Lake Biwa, Shiga)* | 3D (Three.js) | Yes | **The one I am proudest of.** A mysterious atmosphere equally striking by day and by night, carried by visual restraint while staying lightweight in Three.js. |
| **`variant-7`** | **Railroad Crossing - Kamakurakōkō-mae** *(Enoden Line)* | 3D (Three.js) | Yes | **The most complex and time-consuming to build.** A tribute to the *fumikiri* ubiquitous across Japan and anime (*Slam Dunk*, *5 Centimeters per Second*, *Your Lie in April*). High detail density without tanking performance. |
| **`variant-5`** | **Chureito Pagoda** *(Fujiyoshida, Yamanashi)* | 3D (Three.js) | - | **The iconic panorama facing Mount Fuji.** Night mode looks gorgeous, though it remains the heaviest scene in the app despite multiple optimization passes. |
| **`variant-3`** | **3D Zen Garden** | 3D (Three.js) | Yes | Translating the Japanese garden universe into volume and depth. |
| **`variant-4`** | **Meguro River** *(Nakameguro, Tokyo)* | 3D (Three.js) | Yes | **The hardest one to capture.** Slightly underwhelmed by the final look compared to the real atmosphere of cherry trees overhanging the canal, though I still wanted to keep it in. |

#### 3D Previews vs. Inspiration Photos

> *The locations below are included right out of the box in Tabi Planner's starter dataset.*

##### Shirahige-jinja - Lake Biwa (`variant-6`)
| 3D Render in Tabi Planner | Inspiration Photo |
| :---: | :---: |
| ![3D Render Shirahige-jinja](./docs/screenshots/variant-6-shirahige.png) | ![Inspiration Shirahige-jinja](./docs/inspirations/shirahige-jinja.jpg) |

##### Kamakurakōkō-mae Crossing - Enoden Line (`variant-7`)
| 3D Render in Tabi Planner | Inspiration Photo |
| :---: | :---: |
| ![3D Render Enoden Crossing](./docs/screenshots/variant-7-enoden.png) | ![Inspiration Kamakurakōkō-mae](./docs/inspirations/kamakurakokomae.webp) |

##### Chureito Pagoda - Fujiyoshida (`variant-5`)
| 3D Render in Tabi Planner | Inspiration Photo |
| :---: | :---: |
| ![3D Render Chureito Pagoda](./docs/screenshots/variant-5-chureito.png) | ![Inspiration Chureito Pagoda](./docs/inspirations/chureito-pagoda.jpg) |

##### Meguro River - Tokyo (`variant-4`)
| 3D Render in Tabi Planner | Inspiration Photo |
| :---: | :---: |
| ![3D Render Meguro River](./docs/screenshots/variant-4-meguro.png) | ![Inspiration Meguro River](./docs/inspirations/meguro-river.jpg) |

---

### 4. Tech Stack

- **Framework & Language:** Next.js (App Router), React, TypeScript
- **Styling & Typography:** Tailwind CSS, native CSS variables (`light-dark()`, *Washi* & *Sumi* palettes), `Geist`, `Geist Mono`, and `Noto Sans JP` fonts, `Lucide React` icons
- **State Management & Persistence:** Zustand (domain-split stores: geography, itineraries, theme, language) + **Dexie.js / IndexedDB** (persistent local storage)
- **Mapping & Interactions:** Leaflet & React-Leaflet (custom panes, Bézier curves, administrative GeoJSON), `@dnd-kit` (multi-container drag and drop)
- **3D & Procedural Audio:** Three.js & Web Audio API (real-time sound synthesis synced to animations)

---

### 5. Development Approach: Spec-Driven Development (SDD) & AI

This project was built using a **Spec-Driven Development (SDD)** approach rather than *vibe coding*.

#### SDD vs. Vibe Coding
- ***Vibe Coding*** means chaining intuitive prompts asking directly for code, risking incoherent patches, loss of architectural control, and unmaintainable technical debt.
- ***Spec-Driven Development (SDD)*** requires laying out clear specifications before generating any code: geographic data model, hierarchy rules (notably Tokyo's 23 special wards exception), filter behavior, cascading visibility rules, and performance constraints. AI then executes along well-defined rails.

#### Tooling & Lessons Learned
- **Model & Environment:** Built exclusively with **Gemini Hydrogen**, mostly directly from the web interface, and occasionally in **Antigravity** paired with **Swarm** and plugins like **Modern Web Guidance**.
- **The reality of a free-tier plan:** While this model is a genuine game changer, reaching this level of polish on a **free plan** required strict discipline (tight context slicing, quota management, precise iterations). A paid plan would have gotten me there much faster, especially on the 3D scenes, where access to tools like **Blender's MCP** would have made scene modeling and optimization significantly easier.