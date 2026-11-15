export const SITE_URL = 'https://www.arohaninfotech.com'

export const seoPages = {
  home: {
    path: '/',
    title: 'Website Development & Custom Software in India | Arohan InfoTech',
    description: 'Arohan InfoTech builds responsive websites, web applications, custom software, and UI/UX experiences for businesses across India.',
    breadcrumb: 'Home',
  },
  company: {
    path: '/company',
    title: 'About Arohan InfoTech | Website & Software Development',
    description: 'Meet Arohan InfoTech, a software development partner helping businesses build modern websites, custom applications, and digital products.',
    breadcrumb: 'Company',
  },
  services: {
    path: '/services',
    title: 'Web Development & Software Services in India | Arohan InfoTech',
    description: 'Explore Arohan InfoTech services: website development, custom software, UI/UX design, and website maintenance for growing businesses.',
    breadcrumb: 'Services',
  },
  technologies: {
    path: '/technologies',
    title: 'Web Development Technologies | Arohan InfoTech',
    description: 'See the technologies Arohan InfoTech uses for web development and software projects, including React, Angular, Node.js, Python, and .NET.',
    breadcrumb: 'Technologies',
  },
  portfolio: {
    path: '/portfolio',
    title: 'Web & Software Project Portfolio | Arohan InfoTech',
    description: 'Browse selected website and software projects from Arohan InfoTech. Contact the team to discuss a project for your business.',
    breadcrumb: 'Portfolio',
  },
  internships: {
    path: '/internships',
    title: 'Software Development Internships | Arohan InfoTech',
    description: 'Explore current Arohan InfoTech internship opportunities and practical learning experiences in web and software development.',
    breadcrumb: 'Internships',
  },
  login: {
    path: '/login',
    title: 'Login | Arohan InfoTech',
    description: 'Sign in to your Arohan InfoTech account.',
    breadcrumb: 'Login',
    noindex: true,
  },
  forgotPassword: {
    path: '/forgot-password',
    title: 'Reset Password | Arohan InfoTech',
    description: 'Reset the password for your Arohan InfoTech account.',
    breadcrumb: 'Reset password',
    noindex: true,
  },
  createAccount: {
    path: '/create-account',
    title: 'Create an Account | Arohan InfoTech',
    description: 'Create an Arohan InfoTech account.',
    breadcrumb: 'Create account',
    noindex: true,
  },
  admin: {
    path: '/admin',
    title: 'Admin | Arohan InfoTech',
    description: 'Arohan InfoTech account administration.',
    breadcrumb: 'Admin',
    noindex: true,
  },
}

export const seoRouteEntries = Object.entries(seoPages).map(([page, metadata]) => ({
  page,
  ...metadata,
}))

export const getCanonicalUrl = (page) => {
  const metadata = seoPages[page]
  if (!metadata) throw new Error(`Unknown SEO page: ${page}`)
  return `${SITE_URL}${metadata.path}`
}

export const getStructuredData = (page) => {
  const metadata = seoPages[page]
  if (!metadata) throw new Error(`Unknown SEO page: ${page}`)

  const organization = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Arohan InfoTech',
    url: SITE_URL,
    logo: `${SITE_URL}/Arohan Logo.png`,
    email: 'arohaninfotech1719@gmail.com',
    telephone: '+91 84602 00521',
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'customer service',
      email: 'arohaninfotech1719@gmail.com',
      telephone: '+91 84602 00521',
    },
  }

  const breadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: SITE_URL,
      },
      ...(metadata.path === '/' ? [] : [{
        '@type': 'ListItem',
        position: 2,
        name: metadata.breadcrumb,
        item: getCanonicalUrl(page),
      }]),
    ],
  }

  return [
    organization,
    ...(page === 'home' ? [{
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'Arohan InfoTech',
      url: SITE_URL,
    }] : []),
    breadcrumb,
  ]
}
