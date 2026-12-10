export const profile = {
  name: 'Naufal Sani',
  role: 'Software Engineer',
  location: 'Jakarta, Indonesia',
  availability: 'Open to new opportunities',
  current: 'Shopee',
  past: ['EY', 'Samsung', 'Traveloka'],
  tagline: 'I build web and mobile products with React, TypeScript and Flutter.',
  // Lead paragraph of the About section, set large.
  intro: 'I build products end to end, from first idea to something people use every day.',
  // Supporting paragraph: the track record in one breath.
  story:
    'Currently on account and notifications at Shopee. Before that I led the web team ' +
    "behind Toyota's dealer platform, shipped Telematics to 30,000+ drivers, and launched " +
    'Tokkoo, my own offline POS app.',
  aiming: ['Software that makes real work simpler', 'Outcomes over shipped features'],
  closing: "Let's build something worth shipping.",
  // Scannable proof points surfaced in the hero — the numbers a recruiter
  // would otherwise have to dig out of the experience section.
  stats: [
    { value: '4+', label: 'years shipping software' },
    { value: '30k+', label: 'drivers on my Telematics features' },
    { value: '3,000+', label: 'Toyota outlets on my team’s platform' },
    { value: '50+', label: 'Samsung TV models shipped' },
  ],
  // Grouped so the stack reads at a glance.
  skills: [
    { group: 'Web', items: ['React', 'TypeScript', 'TanStack Query', 'Tailwind CSS'] },
    {
      group: 'Mobile',
      items: ['Flutter', 'Firebase', 'Google Maps', 'App Store & Play releases'],
    },
    {
      group: 'Backend & Cloud',
      items: [
        'Java Spring Boot',
        'Go',
        'PostgreSQL',
        'AWS',
        'Azure',
        'Docker',
        'Kubernetes',
        'Terraform',
      ],
    },
  ],
  education: {
    school: 'Universitas Indonesia',
    degree: 'Bachelor of Computer Science',
    year: '2023',
    note: 'Teaching assistant for Computer Networks',
  },
  certification: {
    name: 'Samsung Professional Software Engineer',
    issuer: 'Samsung',
    note: 'Earned at Samsung Research Indonesia',
  },
  email: 'naufal.sani2001@gmail.com',
  resumeUrl: '/Resume.pdf',
  portrait: '/portrait.jpg',
  socials: [
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/naufal-sani' },
    { label: 'Email', href: 'mailto:naufal.sani2001@gmail.com' },
  ],
}

export type Experience = {
  company: string
  href: string
  role: string
  period: string
  summary: string
  stack: string[]
}

export const experiences: Experience[] = [
  {
    company: 'Shopee (SEA Limited)',
    href: 'https://shopee.com',
    role: 'Software Engineer (Web)',
    period: 'Feb 2025 — Present',
    summary:
      'Web experiences inside the Shopee app for the User, Account and Notification domain. ' +
      'Use AI agents to speed up technical documentation.',
    stack: ['React', 'TypeScript', 'AI Agents'],
  },
  {
    company: 'Ernst & Young',
    href: 'https://www.ey.com',
    role: 'Senior Software Engineer (Web & Mobile)',
    period: 'Apr 2024 — Feb 2025',
    summary:
      'Acting lead of a six-person web team on the platform used by 3,000+ Toyota dealer ' +
      'outlets. Built Telematics in the mTOYOTA app, now used by 30,000+ drivers.',
    stack: ['React', 'TanStack Query', 'Flutter'],
  },
  {
    company: 'Samsung Research Indonesia',
    href: 'https://www.samsung.com/id/srin',
    role: 'Software Engineer (TV)',
    period: 'Jul 2023 — Apr 2024',
    summary:
      'Ambient Mode and Art Mode across 50+ QLED and The Frame models, shipped to 120+ ' +
      'countries. Certified Samsung Professional Software Engineer.',
    stack: ['Tizen', 'C#', '.NET'],
  },
  {
    company: 'Cofounderie',
    href: 'https://cofounderie.com',
    role: 'Intern Software Engineer (Mobile)',
    period: 'Apr 2023 — Jul 2023',
    summary:
      'Version management for Grumpy Royal, a learn-to-code app, in Flutter and Firebase ' +
      'with a UK-based team.',
    stack: ['Flutter', 'Firebase'],
  },
  {
    company: 'Traveloka',
    href: 'https://www.traveloka.com',
    role: 'Intern Software Engineer (Backend)',
    period: 'Aug 2022 — Dec 2022',
    summary:
      'Migrated seven microservices from EC2 to AWS ECS: up to 40% lower infra cost, 2× ' +
      'faster builds.',
    stack: ['Java Spring Boot', 'AWS', 'Terraform', 'PostgreSQL'],
  },
  {
    company: 'Impact.',
    href: 'https://www.impactfirst.co',
    role: 'Intern Software Engineer (Odoo)',
    period: 'Feb 2022 — Apr 2022',
    summary:
      'Custom Odoo modules for sales reporting and inventory, with automated alerts, ' +
      'scheduled jobs and role-based access.',
    stack: ['Odoo', 'PostgreSQL'],
  },
]

export type Shot = {
  // Add `src` (path under /public or an imported asset) when you have a real
  // screenshot; until then a light placeholder frame is shown.
  src?: string
  caption: string
}

export type Project = {
  slug: string
  context: string // e.g. "Shopee · Web Platform" — the eyebrow line
  title: string
  year: string
  problem: string // one-line hook shown on the card
  detail: string // what was built — shown on featured cards and in the modal
  highlights?: string[] // the hard parts, listed in the modal
  role?: string
  impact?: string
  status?: string // single accent pill, e.g. "Live", "30k+ users"
  stack: string[]
  href?: string
  links?: { label: string; href: string }[] // external destinations shown in the modal
  featured: boolean
  // `shots[0]` doubles as the card cover. Add `src` for real captures.
  shots: Shot[]
}

// Real work, featured first. Drop a screenshot path into a shot's `src` to
// replace the light placeholder frame.
export const projects: Project[] = [
  {
    slug: 'tokkoo',
    context: 'Tokkoo · Mobile POS',
    title: 'Tokkoo — Offline Cashier',
    year: '2025',
    problem: 'Offline-first point of sale for small businesses.',
    detail:
      'Products, orders, payments and receipt printing, all offline. Every currency, 50+ ' +
      'languages. Designed, built and shipped solo.',
    highlights: [
      'Works fully offline',
      'ESC/POS receipt printing over Bluetooth and EDC terminals',
      'Purchase validation on AWS Lambda, DynamoDB and Play Billing',
      '50+ languages, regional pricing in 143 Play markets',
    ],
    role: 'Solo — design & engineering',
    impact: 'Live on Google Play',
    status: 'Live',
    stack: ['Flutter', 'AWS Lambda', 'DynamoDB'],
    href: 'https://tokkoo.app',
    links: [
      { label: 'Website', href: 'https://tokkoo.app' },
      {
        label: 'Google Play',
        href: 'https://play.google.com/store/apps/details?id=com.tokkoo.tokkoo',
      },
    ],
    featured: true,
    shots: [
      { src: '/projects/tokkoo/tokkoo-feature.webp', caption: 'Sell. Print. Anywhere.' },
      { src: '/projects/tokkoo/tokkoo-pos.webp', caption: 'Point of sale' },
      { src: '/projects/tokkoo/tokkoo-dashboard.webp', caption: 'Dashboard' },
      { src: '/projects/tokkoo/tokkoo-products.webp', caption: 'Manage products' },
      { src: '/projects/tokkoo/tokkoo-payment-methods.webp', caption: 'Payment methods' },
      { src: '/projects/tokkoo/tokkoo-cart.webp', caption: 'Cart' },
      { src: '/projects/tokkoo/tokkoo-checkout.webp', caption: 'Checkout' },
      { src: '/projects/tokkoo/tokkoo-receipt.webp', caption: 'Receipt' },
      { src: '/projects/tokkoo/tokkoo-report.webp', caption: 'Sales report' },
    ],
  },
  {
    slug: 'm-toyota',
    context: 'Toyota · mTOYOTA App',
    title: 'Vehicle Telematics',
    year: '2024',
    problem: "Live vehicle data on every owner's phone.",
    detail:
      'The Telematics experience in the mTOYOTA app: live vehicle status, driving insights ' +
      'and trip history, on iOS and Android.',
    highlights: [
      'Live location, tracking and geofences on Google Maps',
      'Notification flows with event triggers and deep links',
      'Telematics business rules turned into app logic and specs',
    ],
    role: 'Solution Developer · EY',
    impact: 'In the hands of 30,000+ active drivers',
    status: '30k+ users',
    stack: ['Flutter', 'Google Maps'],
    links: [
      {
        label: 'Google Play',
        href: 'https://play.google.com/store/apps/details?id=com.toyota.m&hl=en',
      },
    ],
    featured: true,
    shots: [
      { src: '/projects/m-toyota/mtoyota-overview.webp', caption: 'Live Connected' },
      { src: '/projects/m-toyota/mtoyota-gps.webp', caption: 'Integrated GPS' },
      { src: '/projects/m-toyota/mtoyota-ownership.webp', caption: 'Smart Ownership' },
      { src: '/projects/m-toyota/mtoyota-services.webp', caption: 'Everything in one app' },
    ],
  },
  {
    slug: 'dxmi',
    context: 'Toyota · Dealer App',
    title: 'DXMI — Dealer Platform',
    year: '2024',
    problem: 'One platform for 3,000+ dealer outlets.',
    detail:
      'Led the six-person web team on the platform Toyota dealers use daily for sales, test ' +
      'drives, after-sales and reporting.',
    role: 'Solution Developer (Lead Web Developer) · EY',
    impact: 'Used across 3,000+ outlets nationally',
    status: '3,000+ outlets',
    stack: ['React', 'TanStack Query'],
    featured: true,
    shots: [
      { src: '/projects/dxmi/dxmi-login.webp', caption: 'Sign in' },
      { src: '/projects/dxmi/dxmi-home.webp', caption: 'Sales dashboard' },
      { src: '/projects/dxmi/dxmi-test-drive.webp', caption: 'Test drive details' },
      { src: '/projects/dxmi/dxmi-customer.webp', caption: 'Customer detail' },
      { src: '/projects/dxmi/dxmi-timeslot.webp', caption: 'Timeslot management' },
      { src: '/projects/dxmi/dxmi-notifications.webp', caption: 'Notifications' },
      { src: '/projects/dxmi/dxmi-order-tracking.webp', caption: 'Order tracking' },
      { src: '/projects/dxmi/dxmi-service-detail.webp', caption: 'Service detail' },
      { src: '/projects/dxmi/dxmi-attack-list.webp', caption: 'After-sales attack list' },
      { src: '/projects/dxmi/dxmi-suspects.webp', caption: 'Lead suspects' },
      { src: '/projects/dxmi/dxmi-filter.webp', caption: 'Lead filter builder' },
    ],
  },
  {
    slug: 'ecs-migration',
    context: 'Traveloka · Backend',
    title: 'Microservice Migration',
    year: '2022',
    problem: 'Lower infra cost, faster builds.',
    detail:
      'Seven microservices moved from EC2 to AWS ECS with Terraform: up to 40% lower cost, ' +
      '2× faster builds.',
    role: 'Software Engineer · Traveloka',
    status: '−40% cost',
    stack: ['AWS', 'Terraform', 'Java Spring Boot'],
    featured: false,
    shots: [
      {
        src: '/projects/ecs-migration/ecs-architecture.webp',
        caption: 'CI/CD pipeline architecture',
      },
    ],
  },
  {
    slug: 'art-and-ambient',
    context: 'Samsung · Smart TV',
    title: 'Ambient & Art Mode',
    year: '2023',
    problem: 'Idle TVs as ambient art.',
    detail: 'Ambient Mode and Art Mode on 50+ QLED and The Frame models, in 120+ countries.',
    role: 'Software Engineer · Samsung',
    status: '50+ models',
    stack: ['Tizen', 'C#', '.NET'],
    featured: false,
    shots: [
      { src: '/projects/art-and-ambient/art-frame.webp', caption: 'Art Mode on The Frame' },
    ],
  },
  {
    slug: 'grumpy-royal',
    context: 'Cofounderie · Mobile',
    title: 'Grumpy Royal',
    year: '2023',
    problem: 'A learn-to-code game, built with a UK team.',
    detail: 'Version management for Grumpy Royal in Flutter and Firebase.',
    role: 'Software Engineer · Cofounderie',
    stack: ['Flutter', 'Firebase'],
    links: [
      { label: 'Website', href: 'https://www.grumpyroyal.com/' },
      {
        label: 'App Store',
        href: 'https://apps.apple.com/id/app/learn-to-code-grumpy-royal/id6476832300',
      },
    ],
    featured: false,
    shots: [
      { src: '/projects/grumpy-royal/grumpy-hero.webp', caption: 'Learn real coding' },
      { src: '/projects/grumpy-royal/grumpy-challenges.webp', caption: 'Bite-sized challenges' },
      { src: '/projects/grumpy-royal/grumpy-curriculum.webp', caption: 'Professional curriculum' },
    ],
  },
]
