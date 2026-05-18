# Content (Blog/News)

## Purpose
Provide simple CMS-style blog/news content for the ecommerce site.

## Routes
- Public: GET /content, GET /content/:slug
- Admin: POST /admin/content, GET /admin/content, GET /admin/content/:id, PATCH /admin/content/:id, DELETE /admin/content/:id

## Notes
- Slug is auto-generated from title if not provided.
- Public routes only return published content.
- Data is stored in MongoDB (collection: contents).
