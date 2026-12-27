# Portfolio — Living Portrait

Portfolio interactif construit avec **React 19 + Vite + TypeScript + Tailwind CSS + Framer Motion**, avec un **Hero Living Portrait WebGL** (physique élastique, suivi du regard, clignement, expressions interactives et animations).

## Lancer en local

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # build de production -> dist/
npm run preview  # prévisualiser le build
```

## Personnalisation rapide

| Quoi | Fichier |
| --- | --- |
| Nom, titre du hero, bio, email, GitHub, ville | `src/data/profile.ts` |
| Liste des services | `src/data/services.ts` |
| Projets et captures (`public/shots/`) | `src/data/projects.ts` |
| Portrait interactif WebGL (atlas d'expressions) | `src/data/portrait.ts` |
