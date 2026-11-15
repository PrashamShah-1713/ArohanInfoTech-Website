import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { getCanonicalUrl, getStructuredData, seoPages, SITE_URL } from '../seo.js'

const updateMetaTag = (selector, attributes) => {
  let tag = document.head.querySelector(selector)

  if (!tag) {
    tag = document.createElement('meta')
    Object.keys(attributes).forEach((key) => {
      if (key !== 'content') {
        tag.setAttribute(key, attributes[key])
      }
    })
    document.head.appendChild(tag)
  }

  if (attributes.content !== undefined) {
    tag.setAttribute('content', attributes.content)
  }

  return tag
}

const updateLinkTag = (rel, href) => {
  let link = document.head.querySelector(`link[rel="${rel}"]`)

  if (!link) {
    link = document.createElement('link')
    link.setAttribute('rel', rel)
    document.head.appendChild(link)
  }

  link.setAttribute('href', href)
  return link
}

const SEOTags = ({ page }) => {
  const location = useLocation()
  const metadata = seoPages[page]

  useEffect(() => {
    if (!metadata) throw new Error(`Unknown SEO page: ${page}`)

    const canonicalUrl = getCanonicalUrl(page)
    const imageUrl = `${SITE_URL}/Arohan Logo.png`

    document.title = metadata.title
    updateMetaTag('meta[name="description"]', { name: 'description', content: metadata.description })
    updateMetaTag('meta[name="robots"]', {
      name: 'robots',
      content: metadata.noindex ? 'noindex, nofollow' : 'index, follow',
    })
    updateMetaTag('meta[property="og:title"]', { property: 'og:title', content: metadata.title })
    updateMetaTag('meta[property="og:description"]', { property: 'og:description', content: metadata.description })
    updateMetaTag('meta[property="og:url"]', { property: 'og:url', content: canonicalUrl })
    updateMetaTag('meta[property="og:image"]', { property: 'og:image', content: imageUrl })
    updateMetaTag('meta[name="twitter:title"]', { name: 'twitter:title', content: metadata.title })
    updateMetaTag('meta[name="twitter:description"]', { name: 'twitter:description', content: metadata.description })
    updateMetaTag('meta[name="twitter:image"]', { name: 'twitter:image', content: imageUrl })
    updateMetaTag('meta[name="twitter:card"]', { name: 'twitter:card', content: 'summary_large_image' })
    updateLinkTag('canonical', canonicalUrl)

    let structuredData = document.getElementById('seo-structured-data')
    if (!structuredData) {
      structuredData = document.createElement('script')
      structuredData.id = 'seo-structured-data'
      structuredData.type = 'application/ld+json'
      document.head.appendChild(structuredData)
    }
    structuredData.textContent = JSON.stringify(getStructuredData(page))
  }, [page, metadata, location.pathname])

  return null
}

export default SEOTags
