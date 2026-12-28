# Portfolio — Living Portrait

Portfolio interactif construit avec **React 19 + Vite + TypeScript + Tailwind CSS + Framer Motion**, avec un **Hero Living Portrait WebGL** (physique élastique, suivi du regard, clignement, expressions interactives et animations).

## Lancer en local

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # build de production -> dist/
npm run preview  # prévisualiser le build
```

## Mettre en ligne (Vercel)

Le site est publié sur **https://yassmine-portfolio.vercel.app/**.

Après chaque modification, republier avec :

```bash
npm run deploy   # build + déploiement Vercel en production
```

La première fois, Vercel peut demander de se connecter au compte.

Le site est aussi disponible sur GitHub Pages :
**https://yassminette5.github.io/my-portfolio/** (`npm run deploy:pages`).

Le build utilise des chemins relatifs (`base: './'`) pour fonctionner à la fois
en local, sur Vercel et sous le sous-dossier GitHub Pages.

## Personnalisation rapide

| Quoi | Fichier |
| --- | --- |
| Nom, titre du hero, bio, email, GitHub, ville | `src/data/profile.ts` |
| Liste des services | `src/data/services.ts` |
| Projets et captures (`public/shots/`) | `src/data/projects.ts` |
| Portrait interactif WebGL (atlas d'expressions) | `src/data/portrait.ts` |
