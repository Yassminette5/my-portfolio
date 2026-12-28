# Portfolio — Living Portrait

Portfolio interactif construit avec **React 19 + Vite + TypeScript + Tailwind CSS + Framer Motion**, avec un **Hero Living Portrait WebGL** (physique élastique, suivi du regard, clignement, expressions interactives et animations).

## Lancer en local

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # build de production -> dist/
npm run preview  # prévisualiser le build
```

## Mettre en ligne (GitHub Pages)

Le site est publié sur **https://yassminette5.github.io/my-portfolio/**.

Après chaque modification, republier avec :

```bash
npm run deploy   # build + publication de dist/ sur la branche gh-pages
```

Le build utilise des chemins relatifs (`base: './'`) pour fonctionner à la fois
en local et sous le sous-dossier GitHub Pages.

## Personnalisation rapide

| Quoi | Fichier |
| --- | --- |
| Nom, titre du hero, bio, email, GitHub, ville | `src/data/profile.ts` |
| Liste des services | `src/data/services.ts` |
| Projets et captures (`public/shots/`) | `src/data/projects.ts` |
| Portrait interactif WebGL (atlas d'expressions) | `src/data/portrait.ts` |
