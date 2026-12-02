import { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      // Allow AI bots to access llms.txt for AI discoverability
      {
        userAgent: 'ClaudeBot',
        allow: '/',
      },
      {
        userAgent: 'GPTBot',
        allow: '/',
      },
      {
        userAgent: 'ChatGPT-User',
        allow: '/',
      },
      {
        userAgent: 'PerplexityBot',
        allow: '/',
      },
      {
        userAgent: 'GoogleBot',
        allow: '/',
      },
      // General rules for all other bots
      {
        userAgent: '*',
        allow: '/',
        // /app is a signed-in dashboard, /embed is meant to live inside
        // someone else's page. /d/ and /r/ are deliberately indexable.
        disallow: ['/api/', '/admin/', '/app', '/onboarding', '/login', '/embed/'],
      },
    ],
    sitemap: 'https://jewelryai.app/sitemap.xml',
  }
}
