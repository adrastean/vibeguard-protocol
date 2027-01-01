# Robots & Sitemap

Replace `https://example.com` (a placeholder domain) with your actual canonical public URL before deploying these files at the site root.

## `robots.txt`

```text
User-agent: *
Allow: /
Disallow: /admin/
Disallow: /api/

Sitemap: https://example.com/sitemap.xml
```

Robots directives are crawl hints, not access control. Authenticate private routes and do not list them in the sitemap. Verify that staging environments are not accidentally indexable.

## `sitemap.xml`

```xml
<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://example.com/</loc>
  </url>
</urlset>
```

Add only public, canonical, indexable URLs that return successful responses. Generate the sitemap from actual routes when the site changes frequently; include `lastmod` only when it reflects a real content update.
