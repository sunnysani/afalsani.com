import { experiences, profile, projects } from './data/portfolio.ts'

/**
 * Single source of truth for everything that lands in <head>. Consumed by the
 * `seoHead` plugin in vite.config.ts, so keep this file free of DOM APIs and
 * path aliases (the Vite config loader does not resolve them).
 */
export const site = {
  url: 'https://afalsani.com',
  title: 'Naufal Sani — Software Engineer | React, TypeScript, Flutter',
  description:
    'Software engineer in Jakarta building web and mobile products with React, TypeScript ' +
    'and Flutter. Currently at Shopee; previously EY, Samsung and Traveloka.',
  ogImage: '/og.jpg',
  ogImageAlt: 'Naufal Sani — Software Engineer. Web and mobile products with React, TypeScript and Flutter.',
  themeColor: '#f7fafc',
  locale: 'en_US',
}

const abs = (path: string) => new URL(path, site.url).href

type Tag = {
  tag: string
  attrs?: Record<string, string>
  children?: string
  injectTo: 'head'
}

const meta = (attrs: Record<string, string>): Tag => ({ tag: 'meta', attrs, injectTo: 'head' })
const link = (attrs: Record<string, string>): Tag => ({ tag: 'link', attrs, injectTo: 'head' })

/** schema.org graph: the site, the profile page, the person, and their work. */
function structuredData(buildDate: string) {
  const personId = `${site.url}/#person`
  const websiteId = `${site.url}/#website`
  const [currentJob] = experiences

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': websiteId,
        url: `${site.url}/`,
        name: profile.name,
        description: site.description,
        inLanguage: 'en',
        publisher: { '@id': personId },
      },
      {
        '@type': 'ProfilePage',
        '@id': `${site.url}/#profile`,
        url: `${site.url}/`,
        name: site.title,
        description: site.description,
        inLanguage: 'en',
        isPartOf: { '@id': websiteId },
        about: { '@id': personId },
        mainEntity: { '@id': personId },
        primaryImageOfPage: abs(site.ogImage),
        dateModified: buildDate,
      },
      {
        '@type': 'Person',
        '@id': personId,
        name: profile.name,
        url: `${site.url}/`,
        image: abs(profile.portrait),
        jobTitle: profile.role,
        description: profile.tagline,
        address: {
          '@type': 'PostalAddress',
          addressLocality: 'Jakarta',
          addressCountry: 'ID',
        },
        worksFor: {
          '@type': 'Organization',
          name: profile.current,
          url: currentJob.href,
        },
        alumniOf: {
          '@type': 'CollegeOrUniversity',
          name: profile.education.school,
        },
        hasCredential: {
          '@type': 'EducationalOccupationalCredential',
          name: profile.certification.name,
        },
        knowsAbout: profile.skills.flatMap((group) => group.items),
        sameAs: profile.socials.map((s) => s.href).filter((href) => href.startsWith('http')),
      },
      {
        '@type': 'ItemList',
        '@id': `${site.url}/#work`,
        name: `Selected work by ${profile.name}`,
        itemListElement: projects.map((project, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          item: {
            '@type': 'CreativeWork',
            name: project.title,
            description: project.detail,
            dateCreated: project.year,
            keywords: project.stack.join(', '),
            creator: { '@id': personId },
            ...(project.href ? { url: project.href } : {}),
            ...(project.shots[0]?.src ? { image: abs(project.shots[0].src) } : {}),
          },
        })),
      },
    ],
  }
}

export function headTags(buildDate: string): Tag[] {
  const canonical = `${site.url}/`
  const image = abs(site.ogImage)

  return [
    meta({ name: 'description', content: site.description }),
    meta({ name: 'author', content: profile.name }),
    meta({ name: 'robots', content: 'index, follow, max-image-preview:large' }),
    meta({ name: 'theme-color', content: site.themeColor }),
    link({ rel: 'canonical', href: canonical }),

    meta({ property: 'og:type', content: 'profile' }),
    meta({ property: 'og:site_name', content: profile.name }),
    meta({ property: 'og:locale', content: site.locale }),
    meta({ property: 'og:url', content: canonical }),
    meta({ property: 'og:title', content: site.title }),
    meta({ property: 'og:description', content: site.description }),
    meta({ property: 'og:image', content: image }),
    meta({ property: 'og:image:width', content: '1200' }),
    meta({ property: 'og:image:height', content: '630' }),
    meta({ property: 'og:image:alt', content: site.ogImageAlt }),
    meta({ property: 'profile:first_name', content: profile.name.split(' ')[0] }),
    meta({ property: 'profile:last_name', content: profile.name.split(' ').slice(1).join(' ') }),

    meta({ name: 'twitter:card', content: 'summary_large_image' }),
    meta({ name: 'twitter:title', content: site.title }),
    meta({ name: 'twitter:description', content: site.description }),
    meta({ name: 'twitter:image', content: image }),
    meta({ name: 'twitter:image:alt', content: site.ogImageAlt }),

    {
      tag: 'script',
      attrs: { type: 'application/ld+json' },
      // Escape "<" so the JSON can never close the script element early.
      children: JSON.stringify(structuredData(buildDate)).replace(/</g, '\\u003c'),
      injectTo: 'head',
    },
  ]
}

export function sitemapXml(buildDate: string) {
  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    '  <url>\n' +
    `    <loc>${site.url}/</loc>\n` +
    `    <lastmod>${buildDate}</lastmod>\n` +
    '  </url>\n' +
    '</urlset>\n'
  )
}
