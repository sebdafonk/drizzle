# Drizzle

Studio de musique de poche : app web pour iPad, programme Windows (`pc/`, Electron) et VST3 Windows (`vst/`, DPF). Dépôt public `sebdafonk/drizzle`, GPL-3.0. État décrit : 26 décembre 2026, commit `4d9b2f4`, app `2026-12-26 c`, VST 0.5.0.

## Règles de travail
- Échanger en français. Interface de l'app en anglais.
- Relire `main` (`git pull`) avant de commencer : l'utilisateur modifie aussi le dépôt.
- **Demander l'accord avant chaque push, en nommant les fichiers.** Tout push sur `main` publie le site utilisé sur l'iPad : https://sebdafonk.github.io/drizzle/
- Tester avant de proposer un envoi, et dire ce qui n'a pas été testé (Chromium n'est pas Safari).
- Ne pas créer de Release GitHub : l'utilisateur s'en charge.

## À ne jamais casser
- **Sauvegardes :** garder les bases IndexedDB `drizzle` (stores `chunks`, `kv`) et `drizzle-sounds` (store `audio`), et leurs clés. Sinon la bande de l'utilisateur est perdue.
- **VST :** ne pas changer `DISTRHO_PLUGIN_BRAND_ID` (`Drzl`) ni `DISTRHO_PLUGIN_UNIQUE_ID` (`DzSy`). Ajouter les nouveaux paramètres seulement à la fin (161 aujourd'hui). Sinon les projets enregistrés perdent le plugin ou leurs réglages.
- **Fins de ligne : LF partout.** En CRLF, `pc/tools/prepare.js` échoue. Vérifier que `git config core.autocrlf` répond `false`.
- **Safari :** `openAudio()` doit être appelé directement dans l'appui sur Start. Les doigts sont lus par les événements tactiles, pas les pointer events.
- **Licence :** GPL-3.0 pour tout le dépôt, car les 7 effets viennent de `Bombest-Audio/op1-fx`.

## À faire à chaque changement
- Changer la ligne `Version` dans `app.js` à chaque envoi. Pour le VST : `getVersion` dans `vst/src/Plugin.hpp`.
- Nouveau fichier web : l'ajouter à la liste de `sw.js` et à celle de `pc/tools/prepare.js`.
- Moteur C modifié : mettre à jour `source.txt`, puis recompiler `dsp.js`. Le VST est construit depuis `source.txt`.
- Interface modifiée : refaire le manuel (`manual/README.md`). Si le nombre de pages change, le corriger dans `help.js` et `sw.js`.

## Où trouver quoi
| Fichier | Rôle |
|---|---|
| `index.html`, `app.css` | page et styles |
| `app.js` | interface, clavier, séquenceurs, presets, import, export, sauvegarde |
| `worklet.js` | fil audio : bande 8 pistes, calage des séquenceurs |
| `dsp.js` | moteur compilé (WebAssembly en base64), ne pas modifier à la main |
| `source.txt` | source C du moteur, `build.sh`, effets op1-fx |
| `lfo.js` | LFO par synthé, partagé par l'écran et le fil audio |
| `scenes.js` | dessins animés, aussi exécutés par le VST (QuickJS) |
| `skin.css`, `skin.js`, `skin/` | façade métal sombre et claire, images aussi utilisées par le VST |
| `backup.js`, `pack.js` | lecture des sauvegardes OP-1, écriture des WAV et zip |
| `help.js`, `manual/` | touches Manual et Donate, manuel PDF |
| `pc/`, `vst/` | programme Windows et VST3, un `README.md` dans chacun |

## Lancer et compiler
- **App web :** servir la racine en HTTP, par exemple `npx http-server -c-1`, puis ouvrir l'adresse `localhost`.
- **Programme PC**, dans `pc/` (Node.js) : `npm install`, `npm run prepare-app`, puis `npm start` pour essayer ou `node tools/package.mjs win32` pour produire `dist/Drizzle-win32-x64`.
- **VST**, sous Linux ou WSL : suivre `vst/README.md` (DPF dans `vst/dpf`, puis `sh build-windows.sh`). Résultat : `vst/bin/Drizzle.vst3`, à copier dans `C:\Program Files\Common Files\VST3`. Garder `-fno-fast-math`, nécessaire à QuickJS.
- **`dsp.js` :** extraire les fichiers de `source.txt`, puis clang vers wasm32 et `wasm-ld`. Les chemins de `build.sh` sont à adapter.

## Branches
- `main` : version de référence, publiée sur l'iPad.
- `downloads` : programmes compilés à télécharger. **Ne jamais la fusionner dans `main`.** À chaque remplacement, mettre à jour version, SHA-256 et commit dans son `README.md`. GitHub refuse les fichiers de plus de 100 Mo, et le `.7z` du PC est juste en dessous.
- `desktop-and-vst` : ancienne, déjà fusionnée.

## Design
- Dessins, formes et noms originaux : s'inspirer du fonctionnement de l'OP-1, ne pas reprendre ses visuels.
- Aluminium brossé sombre ou gris clair, écrans noirs, traits très fins. Couleurs : `#5A84FF`, `#57EFA4`, `#FF5266`, `#CFCBFA`.
- Encodeurs sans nom de paramètre dans l'app, avec le nom dans le VST.
- `donate.svg` est commun à tous les projets DAFONK : ne pas le redessiner.
- Fabricant affiché du VST : DAFONK.

## Reste à vérifier
- iPad : version `2026-12-26 c`, bande et sons toujours présents, fluidité, export, latence d'enregistrement.
- REAPER : son, fenêtre, reprise d'un projet, page Voice.
- PC : clavier MIDI. Import d'un vrai zip OP-1.

## Idées en attente
Resampling de la bande vers Sampler ou Drums, micro pour le Sampler, passe-haut dans Vapor, samples personnels dans le VST, boutons MIDI vers les encodeurs (PC), défilement et zoom de la bande à deux doigts (iPad).
