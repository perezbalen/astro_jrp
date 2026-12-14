# Vault translation pilot

The existing vault remains the authoring surface. Open src/content in Obsidian and use normal Markdown. No plugin installation is necessary. The current config keeps automatic generation off during adoption. Builds and CI never contact a translation provider.

## Work on one note

Run commands from the repository root with pnpm 9.12.3 and Node 22. Use forward slashes relative to the vault for --file. Run `pnpm run i18n:audit --json` to see proposed languages, groups, paths, request counts and review flags. No file is written by the audit. An unknown language shows both candidate targets. The detector counts configured words and requires at least five matching words and a lead greater than four to one. Check proposals manually.

Keep the original filename. Set lang to en or es in Properties to resolve an uncertain source. Leave sourceLang and translationKey empty by omitting the properties completely until migration. For a new group, the metadata operation sets sourceLang equal to lang and assigns a UUID. Never change those fields when correcting a translation.

The following example starts with a dry run. Only use the apply commands for an approved note.

```sh
pnpm run i18n:migrate --file posts/example/index.md --dry-run
pnpm run i18n:migrate --file posts/example/index.md --apply
pnpm run i18n:translate --file posts/example/index.md --target en --dry-run
pnpm run i18n:translate --file posts/example/index.md --target en --apply
pnpm run i18n:validate
```

The example assumes a Spanish original. English originals take --target es. A flat example.md gains example.en.md and a folder index.md gains index.en.md. Both share assets. Collection and batch selectors are --collection NAME and --all. Review scope and potential costs before applying either. No apply means no writes. Dry-run wins over apply. Translate requires metadata first. It skips blocked rows and prints statuses. Validate separately to enforce coverage.

## Preferencias de traducción

Edite [glossary.json](glossary.json) o indique el cambio en el chat. Por ejemplo, «En diseño de videojuegos, traduzca puzzle como acertijo y conserve Puzzle Blueprint como nombre de la aplicación». Añada una entrada por acepción en es.terminos con original, traduccion y contexto. Las excepciones para nombres propios tienen prioridad. El campo voz define el trato de usted y el tono bogotano. El campo cursiva indica qué extranjerismos deben destacarse.

Las dos pasadas reciben las reglas del idioma de destino. En la segunda, OpenAI identifica las expresiones y el programa aplica la cursiva en Markdown. Se conservan los destinos de los enlaces, los metadatos sin formato, el código y las cursivas existentes. Revise las decisiones lingüísticas, especialmente si una palabra se usa con dos sentidos en un mismo fragmento. Cambiar el glosario no invalida traducciones previas ni inicia solicitudes de pago. Las correcciones de textos existentes se revisan por separado.

## Provider and privacy

The OpenAI adapter reads OPENAI_API_KEY from the process environment or the root .env only when invoked. Environment variables take precedence. I18N_MODEL defaults to gpt-6-luna, which uses reasoning_effort none for both passes. Keep .env ignored and outside the vault. Never use PUBLIC_ variables. The endpoint is fixed to OpenAI Chat Completions with redirects disabled and store false.

Each source batch contains up to 60 fragments and 6,000 source characters. The first request translates into American English or neutral Latin American Spanish with professional terminology intact. The second compares the draft with the original and polishes for a native reader. Both requests use required numbered fields. Estimated calls count both passes, excluding failures and manual retries. The final Markdown must pass structural validation before writing. Dry runs, builds and validation do not invoke the API.

On HTTP 429, read the CLI message. For api_key_spend_limit_exceeded wait for the monthly reset or ask the project owner to review the API key's spending limit in OpenAI project settings. For project or organization limits check the corresponding budget and billing. For exhausted credits check the prepaid balance. For a temporary rate limit wait before retrying. On 401 check expiration or revocation and replace the key in .env or the overriding environment. See [OpenAI error codes](https://developers.openai.com/api/docs/guides/error-codes/). No automatic retries. A timeout (90 seconds), refusal or invalid response stops the note. Previously completed requests may incur charges. Rerun the same single-note command once access is restored.

Only configured collection paths are scanned. Dot folders, symlinks, private notes, publish false, drafts and ineligible books are excluded from generation. Keep secrets and sensitive files outside published collections. Existing asset synchronization can copy media even without a public detail route. The credential pattern check is limited. The adapter combines the general guidance in site.mjs with target-specific rules in glossary.json for both provider passes. Keep product and book titles, proper names and quotations intact. Check translations of excerpts and terminology with the author.

## Review and recovery

Open both sibling notes in Obsidian. Compare working changes with `git diff -- src/content scripts/i18n/state.json` and inspect new untracked notes separately. A manual edit is preserved. A stale target is eligible for automatic replacement only if it still matches the generated baseline. Incremental updates require at least two distinct stable top-level headings, unchanged YAML headers and unchanged translated blocks for the affected sections. Inserted, removed, repeated or reordered headings disable partial merging. Paragraph edits within a single section are treated as potentially overlapping. A conflict requires human review. No conflict markers are inserted.

To adopt a human-written sibling, set its matching key, sourceLang, target lang and sibling filename. Correct it against the current original first. Run `pnpm run i18n:accept --file posts/example/index.md --target en --apply` to accept exactly that version. This also resolves a reviewed conflict. Acceptance records hashes and never replaces text. Future source edits to adopted files require review. Explicitly regenerate into a separate working copy for comparison if needed. No force-overwrite command is provided.

Use translationLocked true on a companion to prevent updates. Remove the property to unlock it. Set autoTranslate false on either side to exclude that pair. Both are reported and block strict publishing. For moved or orphaned notes use --json to locate the actual sibling. Restore the source from Git or move the companion beside the correct source in Obsidian using the original base name and locale suffix. Keep the key unchanged, check relative links and rerun validation. Never let the rename plugin discard a companion. A previously tracked missing target is reported as deleted. Restore it from history or supply a replacement and review it.

Commit state.json together with Markdown. It contains hashes, never prose. Stop concurrent publishers and Obsidian Git before applying changes. Writes use same-directory temporary files and compare current bytes before replacement. The entire batch is not transactional. A failure can leave previously completed notes or new source metadata in place. Review Git changes and audit again. If a process died after installing a translation but before recording state, review and accept the sibling. Remove state.json.lock.tmp only after confirming no publisher remains active.

## Publishing and rollback

During migration `publish: false` tolerates untouched legacy notes. Adopted groups must pass validation. `pnpm run i18n:validate --strict` checks full coverage at any time. Test the Pages change on an isolated preview before approving production activation. The local publisher deliberately skips .github and documents, so review and include workflow and report changes separately when committing the integration.

Run `pnpm run i18n:release-check` in a disposable Git checkout to require strict coverage and run the full verification before activation. After approval and complete coverage, setting `strictCoverage: true` applies the coverage gate to normal local publication and CI. Keep `publish: false` for validation without paid generation. The separate `publish: true` option allows Publish_Site.bat to generate eligible translations directly in the vault before taking the verification snapshot and presenting the commit prompt. Push rejection leaves the commit locally. Pull and reconcile both Markdown and state before retrying. CI checks and builds that same revision without provider credentials or bot writes.

For rollback preserve all Markdown and state on a recovery branch first. Restore the previous deployment workflow and application revision through normal reviewed Git reverts. Keep the sibling exclusions in place if reverting the localized routes while companions still exist. Otherwise the starter may route suffixes as ordinary IDs. Rebuild and compare the route inventory before redeploying. Do not remove author corrections or rewrite Git history.

## Adapting another starter

Copy core.mjs, markdown.mjs, provider.mjs, cli.mjs, publish.mjs, glossary.json and a fresh version 1 state manifest with empty entries. Install yaml 2, unified 11, remark-parse 11, remark-gfm 4, remark-math 6 and unist-util-visit 5. Adapt site.mjs with root, state, locales, word lists, fields, glossary and explicit collection policies. Keys name collections. dir overrides a relative path, prefix describes the public route, include and exclude accept regular expressions and eligible takes parsed YAML. fields extends the translatable string allowlist and preserve exempts fields. Keep unknown or nested values shared. Replace chat with a function accepting source, target, glossary and texts and returning an equally sized plain string array.

The Astro adapter is site-specific. Register sibling globs alongside each original schema, exclude suffixes from original and raw scanners, and adapt src/utils/locales.ts, the collection route, indexes, feeds and theme components to the starter. Add dictionaries for each configured locale. This site's Astro adapter expects unsuffixed originals, although the reusable core reads explicit source suffixes too. Keep custom route rules synchronized with actual Astro IDs. Validate every integration against its own generated output.

Run `pnpm run i18n:test`, `pnpm run verify` and `pnpm run i18n:pilot`. The pilot copies fixtures below .astro and removes only its temporary copy. Set I18N_PLAYWRIGHT to the absolute path of an installed Playwright package for optional local Edge testing. No translation keys are required.

## Astro integration and review

### Safety checks during adoption

Set `translationLocked: true` on the original to lock all its targets or on a companion to lock only that locale. A lock blocks automatic processing and validation. Incremental updates keep unchanged heading text out of provider requests. Reordered sections with human revisions require review. A reviewed conflict may be accepted only after comparing both files. Never infer acceptance from a successful Astro build.

When italic annotations are enabled, the provider adapter removes literal single asterisks only around an exact annotated term in the same numbered segment. The existing validator still rejects bold, unmatched or unrelated Markdown. The English example for *jouissance* uses a test glossary. The production glossary remains unchanged.

Use a vault path such as `[[books/bang/index|¡Bang!]]` to distinguish repeated titles. Ambiguous wiki links between adopted groups are disabled and marked with `data-ambiguous-link` in generated HTML. Check these markers before publication. Matching heading sequences permit positional mapping only for a unique depth. When the mapping is uncertain the original fragment remains for manual review.

The sync script and file index use `media.mjs`. Hidden original folders block their nested media. Shared attachments require a recognized public reference for new copies. The build stops if a blocked source has a matching public mirror. Review those files separately before removing anything. Public assets already present without a corresponding source, external embeds, and custom markup are outside this check. Keep sensitive material outside public directories. Run the full build script so the media check runs before Astro.

The catalog in src/utils/locales.ts joins siblings to visible originals by key and exact sibling path. A translated book must also satisfy its own Bogotá publication date. Locale feeds live at /{language}/rss.xml and /{language}/feed.xml when posts exist. Legacy listings retain unmarked notes during adoption. Secondary-language lists contain adopted notes only. Switches use full loads. Swup replaces the language control during same-language navigation.

Use stable tag and category IDs in both files. Extend the topic dictionary for new display labels. Book section titles come from the bilingual table in books/categories.md. Leave shared media paths, Markdown destinations, aliases and wiki references in the vault. The Astro middleware uses parse5 source offsets to update rendered anchors on catalog pages. Matching heading counts and levels allow positional fragment mapping. Review reordered or repeated headings, nonstandard wiki syntax and ambiguous titles manually. The location of generated HTML for sitemap filtering assumes the site's default dist directory.

Run the browser pilot with I18N_PLAYWRIGHT set to an absolute Playwright installation containing Chromium support and Edge installed locally. Search is enabled only in the disposable copy. The server binds to loopback and the browser blocks external requests. No form submissions are needed.

### Recovering after interrupted generation

Stop all writers and retain copies of originals, companions and scripts/i18n/state.json. A target and the state file are each written atomically, but they are separate writes. Restore a known matching manifest from backup when possible. Invalid hash records stop scanning. Missing history with an existing companion requires review. Never delete the target or manufacture a generated hash. Compare the source and target, then use the documented single-target accept operation only after reviewing the whole translation. Re-run the dry run and validation. A reviewed human correction can still require manual conflict resolution on a later source edit.
