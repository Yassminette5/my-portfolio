export type Service = {
  number: string
  name: string
  description: string
}

export const SERVICES: Service[] = [
  {
    number: '01',
    name: 'Sites & e-commerce',
    description:
      'Vitrines et boutiques complètes : catalogue, panier, tunnel de commande, paiement à la livraison ou commande WhatsApp. Pensées pour le mobile et pour être trouvées sur Google.',
  },
  {
    number: '02',
    name: 'Applications web',
    description:
      'Next.js et React pour des produits qui vivent après la mise en ligne : espaces clients, tableaux de bord, éditeurs, multilingue arabe / français / anglais.',
  },
  {
    number: '03',
    name: 'Backends & API',
    description:
      "API REST NestJS, base Postgres ou MySQL, authentification JWT avec 2FA, rôles, journal d'audit et back-office pour que le client gère son contenu lui-même.",
  },
  {
    number: '04',
    name: 'Desktop & mobile',
    description:
      "Outils internes en Electron ou en Python, applications Android en Kotlin et Flutter — quand un site ne suffit pas et qu'il faut toucher au système.",
  },
  {
    number: '05',
    name: 'Motion & scroll design',
    description:
      "Expériences défilantes, caméras qui traversent une scène, transitions GSAP et Framer Motion. Le mouvement au service du produit, jamais l'inverse.",
  },
  {
    number: '06',
    name: 'Mise en ligne & maintenance',
    description:
      'Déploiement sur Vercel, Netlify ou hébergement mutualisé OVH, nom de domaine, certificats, sauvegardes et corrections après lancement.',
  },
]
