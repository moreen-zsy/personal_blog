export interface ProjectLink {
  label: string;
  href: string;
}

export interface Project {
  id: string;
  year: number;
  /** Date badge, e.g. "30 OCT 2025" */
  date: string;
  title: string;
  category: string;
  /** Archive reference number, e.g. "AR/018" */
  ref: string;
  /** Plate label shown under the image, e.g. "PLATE AR/018" */
  plate: string;
  /** Optional caption revealed by the OPEN CAPTION toggle */
  caption?: string;
  description: string;
  image: string;
  imageAlt: string;
  link?: string;
  links: ProjectLink[];
  /* Kept for future use / filtering */
  role: string;
  duration: string;
  tech: string[];
}

export const projects: Project[] = [
  {
    id: "nebula-analytics",
    year: 2025,
    date: "12 JUN 2025",
    title: "Nebula Analytics",
    category: "SaaS Platform",
    ref: "AR/018",
    plate: "PLATE AR/018",
    caption:
      "Real-time analytics dashboard prototype, captured during the initial design sprint. Processing 2M+ daily events.",
    description:
      "Built a real-time analytics dashboard processing 2M+ daily events. Designed a modular widget system allowing users to compose custom views with drag-and-drop simplicity.",
    image: "https://picsum.photos/seed/nebula-analytics/800/560",
    imageAlt: "Analytics dashboard with colorful data visualizations",
    link: "#",
    links: [
      { label: "Live Demo", href: "#" },
      { label: "GitHub Repo", href: "#" },
    ],
    role: "Lead Frontend Engineer",
    duration: "8 months",
    tech: ["React", "TypeScript", "D3.js", "WebSocket", "Tailwind CSS"],
  },
  {
    id: "wanderlust",
    year: 2025,
    date: "03 MAR 2025",
    title: "Wanderlust Travel Companion",
    category: "Mobile App",
    ref: "AR/017",
    plate: "PLATE AR/017",
    caption: "AI-powered itinerary planning interface, tested across 12 destinations during the beta programme.",
    description:
      "Designed and developed a travel companion app featuring AI-powered itinerary planning, offline maps, and immersive photo journals with geotagged memories.",
    image: "https://picsum.photos/seed/wanderlust-travel/800/560",
    imageAlt: "Travel app interface with scenic destination photos",
    link: "#",
    links: [
      { label: "Case Study", href: "#" },
      { label: "App Store", href: "#" },
    ],
    role: "Product Designer & Developer",
    duration: "5 months",
    tech: ["React Native", "Node.js", "PostgreSQL", "Mapbox", "OpenAI"],
  },
  {
    id: "artisan-roasters",
    year: 2024,
    date: "21 NOV 2024",
    title: "Artisan Roasters",
    category: "E-Commerce",
    ref: "AR/016",
    plate: "PLATE AR/016",
    caption: "Specialty coffee e-commerce platform featuring origin traceability and subscription management.",
    description:
      "Crafted a specialty coffee e-commerce platform with subscription management, origin traceability, and a brewing guide CMS. Increased conversion rate by 34%.",
    image: "https://picsum.photos/seed/artisan-coffee/800/560",
    imageAlt: "Specialty coffee e-commerce website with product photography",
    link: "#",
    links: [
      { label: "Live Site", href: "#" },
      { label: "Behind the Scenes", href: "#" },
    ],
    role: "Full-Stack Developer",
    duration: "6 months",
    tech: ["Next.js", "Stripe", "Sanity CMS", "Vercel", "PostgreSQL"],
  },
  {
    id: "pulse-health",
    year: 2024,
    date: "08 JUL 2024",
    title: "Pulse Health Tracker",
    category: "Health Tech",
    ref: "AR/015",
    plate: "PLATE AR/015",
    caption: "HIPAA-compliant health dashboard with wearable device integration for clinical review.",
    description:
      "Developed a health tracking dashboard with wearable device integration, personalized insights, and HIPAA-compliant data visualization for clinicians.",
    image: "https://picsum.photos/seed/pulse-health/800/560",
    imageAlt: "Health tracking dashboard with vital signs charts",
    link: "#",
    links: [
      { label: "Case Study", href: "#" },
      { label: "Prototype", href: "#" },
    ],
    role: "Frontend Engineer",
    duration: "4 months",
    tech: ["Vue.js", "TypeScript", "Chart.js", "Firebase", "SCSS"],
  },
  {
    id: "lumina-design-system",
    year: 2023,
    date: "15 SEP 2023",
    title: "Lumina Design System",
    category: "Design System",
    ref: "AR/014",
    plate: "PLATE AR/014",
    caption: "Component library serving 12 product teams, built with accessibility and theming in mind.",
    description:
      "Led the creation of a comprehensive design system serving 12 product teams. Built 80+ accessible components with theming, dark mode, and Figma-to-code workflows.",
    image: "https://picsum.photos/seed/lumina-design/800/560",
    imageAlt: "Design system components laid out on a colorful background",
    link: "#",
    links: [
      { label: "Storybook", href: "#" },
      { label: "Figma Library", href: "#" },
    ],
    role: "UI Engineer",
    duration: "10 months",
    tech: ["React", "Storybook", "Figma", "Radix UI", "CSS Custom Properties"],
  },
  {
    id: "greengrid",
    year: 2022,
    date: "27 APR 2022",
    title: "GreenGrid Energy Monitor",
    category: "IoT Dashboard",
    ref: "AR/013",
    plate: "PLATE AR/013",
    caption: "Commercial building energy platform with predictive load modelling and ML-based peak detection.",
    description:
      "Built an energy monitoring platform for commercial buildings, visualizing real-time consumption patterns and predicting peak loads with machine learning models.",
    image: "https://picsum.photos/seed/greengrid-energy/800/560",
    imageAlt: "Energy monitoring dashboard with green data visualizations",
    link: "#",
    links: [
      { label: "Live Demo", href: "#" },
      { label: "Tech Blog", href: "#" },
    ],
    role: "Full-Stack Developer",
    duration: "7 months",
    tech: ["Angular", "Python", "FastAPI", "InfluxDB", "TensorFlow"],
  },
  {
    id: "bookworm",
    year: 2021,
    date: "10 OCT 2021",
    title: "Bookworm Reading Community",
    category: "Social Platform",
    ref: "AR/012",
    plate: "PLATE AR/012",
    caption: "Virtual book clubs and AI-powered reading recommendations, launched to 1,200 founding members.",
    description:
      "Created a reading community platform with virtual book clubs, reading challenges, and AI-powered book recommendations based on reading history and preferences.",
    image: "https://picsum.photos/seed/bookworm-reads/800/560",
    imageAlt: "Reading community platform with book covers and user profiles",
    link: "#",
    links: [
      { label: "Live Site", href: "#" },
      { label: "Product Hunt", href: "#" },
    ],
    role: "Frontend Developer",
    duration: "5 months",
    tech: ["Svelte", "Node.js", "MongoDB", "Socket.io", "Express"],
  },
  {
    id: "pixel-perfect",
    year: 2020,
    date: "19 MAY 2020",
    title: "Pixel Perfect Portfolio Builder",
    category: "SaaS Tool",
    ref: "AR/011",
    plate: "PLATE AR/011",
    caption: "Visual portfolio builder for designers. Grew to 3,000+ active users with zero marketing budget.",
    description:
      "Founded and built a visual portfolio builder helping designers showcase their work. Grew to 3,000+ active users with zero marketing budget through word-of-mouth.",
    image: "https://picsum.photos/seed/pixel-portfolio/800/560",
    imageAlt: "Portfolio builder tool with drag-and-drop design interface",
    link: "#",
    links: [
      { label: "Live Site", href: "#" },
      { label: "Founder Story", href: "#" },
    ],
    role: "Founder & Developer",
    duration: "12 months",
    tech: ["Vue.js", "Nuxt.js", "Tailwind CSS", "Firebase", "Algolia"],
  },
];
