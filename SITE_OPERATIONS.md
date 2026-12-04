# Site Operations

This repository contains both the Astro website and its Obsidian vault. Open `src/content` as the vault. The live site is `https://joserafaelperez.com`, and pushes to `main` deploy through GitHub Pages.

## Working areas

- `src/content/posts`: published articles (`/posts/<id>/`)
- `src/content/pages`: standalone pages (`/<id>/`)
- `src/content/books/<id>/index.md`: individual books (`/libros/<id>/`)
- `src/content/projects`: portfolio entries (`/projects/<id>/`)
- `src/content/special`: copy used by index and utility pages
- `src/content/reference`: Vault CMS/theme reference material; it is not a published content collection
- `src/content/.obsidian`: vault settings and installed plugins
- `src/config.ts`: site identity, navigation, theme, features, and deployment target
- `src/content.config.ts`: frontmatter schemas
- `src/components`, `src/layouts`, `src/pages`, `src/styles`: application code and presentation
- `public`: static files plus generated/synchronized content assets

Astro v5/v6 collection URLs use `entry.id`. Folder-based content uses `<id>/index.md`. Layouts render the H1 from frontmatter. Start note headings at H2 unless the layout already supplies that heading level.

## Add or update a content page

1. Use the existing note for a revision. For a new standalone page, create `src/content/pages/<id>.md`, or `src/content/pages/<id>/index.md` if the page has local assets. Keep those assets beside the note. A request to create or edit a page authorizes the relevant vault changes.
2. Put editable copy in the Markdown body and page properties such as title, cover, and destination links in frontmatter as needed. Use the existing schema in `src/content.config.ts` and extend it when a custom layout needs additional editable fields.
3. Use the [collection route](src/pages/%5B...slug%5D.astro) for `/<id>/`. Add custom presentation in a layout that receives the collection entry. Add a dedicated Astro route only when the feature requires its own routing or response logic.
4. If the page should appear in the header, add its URL under `navigation.pages` in `src/config.ts`. Build and check that the page reflects the note, its assets and links work, and the header opens the correct URL.

## Add or publish a book

1. Create `src/content/books/<id>/index.md` using a unique kebab-case folder name. Use the [¡Bang! note](src/content/books/bang/index.md) as an example. Obsidian shows the note at `books/<id>/index.md`, and the collection generates `/libros/<id>/` and its entry in the `/libros/` catalog.
2. Set `title` in Properties. Add the supplied `authors`, `edition`, and short catalog `description`. Put the provided synopsis in the Markdown body under `## Sinopsis`. Optional details can stay blank until they are available.
3. Save the supplied cover beside the note. Use an `image` property such as `"[[cover.webp]]"` and add `imageAlt`. Put the supplied purchase link in `amazonUrl`. An empty URL hides the **Comprar en Amazon** button.
4. Start with `draft: true` unless the user asks for a published listing. A checked or omitted **draft** property hides the book from the catalog, detail routes, search index, and sitemap in every environment, including localhost. Edit drafts in Obsidian. To publish, uncheck **draft** so the note contains `draft: false`, then follow the [publishing workflow](#publishing).
5. Run `pnpm run check:content` and `pnpm run build`. For a draft, verify that the local and production catalogs omit the book and its detail route. For a published book, verify that the catalog links to its detail page and that the cover and supplied Amazon link render there.

## Local workflow

Use Node 22 and pnpm 9.12.3. On a fresh checkout:

```powershell
npm install --global pnpm@9.12.3
pnpm install --frozen-lockfile
pnpm run doctor
pnpm run dev
```

The preview is normally at `http://localhost:5000` and falls back to port 5001. Keep Vite filesystem strict mode and the Astro dev toolbar enabled.

## Validation

Run the narrowest relevant check while working:

```powershell
pnpm run doctor
pnpm run check:content
pnpm run check
pnpm run build
```

Before publishing, run `pnpm run verify`. The build synchronizes content assets, regenerates aliases/redirects and graph data, then writes the static site to `dist`. Review generated diffs in `astro.config.mjs` and `public/graph/graph-data.json` before committing.

## Publishing

Publishing is a Git operation: commit the intended vault/code/generated changes and push `main` to `origin`. `.github/workflows/deploy.yml` builds and deploys the site to GitHub Pages. Do not push, change DNS, or alter GitHub Pages settings without an explicit request.

## Safe maintenance rules

- Preserve unrelated working-tree changes, especially automatic Obsidian plugin updates.
- Limit vault edits to the notes and assets covered by the user's request. Preserve existing Markdown and frontmatter during unrelated code, layout, or configuration work.
- Use theme tokens/Tailwind theme classes instead of hardcoded UI colors.
- Code that initializes browser behavior must also initialize after Swup page transitions.
- Keep configuration marker comments such as `[CONFIG:...]`; the Obsidian settings plugin depends on them.
- Treat `pnpm-lock.yaml` as authoritative. Do not use `npm install` for project dependencies.
- Upgrade Vault CMS or Astro Modular on a dedicated branch after comparing upstream changes; never run an installer over the personalized site without a recoverable backup.

## Common requests

- New or revised content: update the correct collection and co-locate its assets, then run `pnpm run check:content` and `pnpm run build`.
- Site settings/navigation/theme: update `src/config.ts` without removing config markers, then run `pnpm run verify`.
- Layout or behavior changes: update code, verify initial load and a Swup transition, then run `pnpm run verify`.
- Dependency upgrades: use pnpm, review both manifest and lockfile, and complete a production build.
- Deployment diagnosis: inspect the local build first, then the GitHub Pages workflow run and custom-domain configuration.
