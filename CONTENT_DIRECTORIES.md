# Content upload and discovery

## Current directories

- `assets/modules.json`: bundled fallback list for Bible, EGW and audio modules. Editing it alone requires a new app build.
- `work/egw-library/catalog/v1.json`: generated allowlist for the Cebuano library service.
- `work/egw-library/packs/ceb/<slug>/<version>.json.gz`: generated per-book packs. Source: `D:\REPO\EGW CEBUANO\data\books`.
- `tools/egw-library/build-library.mjs`: converts the Cebuano source; `work/egw-library/tools/validate.mjs` validates the generated catalog and packs.
- `https://github.com/jerdonlee/nf-7e3c2d`: public distribution repository; the app reads its catalogs and packs directly over HTTPS.
- `lib/features/downloads/data/module_importer.dart`: supported text formats and import rules. `MODULES.md` describes the module schema.

`work/egw-library` is local and ignored by Git; it is not a deployed service. Verify redistribution rights for every translation before distribution. The generated catalog's approval flag is not proof of permission.

## General remote catalog

Build with `--dart-define=CONTENT_CATALOG_URL=https://<host>/catalog/v1.json`. For an independent HTTPS catalog, host a JSON document at that URL:

```json
{"schemaVersion":1,"modules":[{"id":"bible-example","title":"Example translation","kind":"bible","format":"json","url":"https://<host>/packs/bible/example.json","expectedBytes":1234,"sha256":"<64 hexadecimal digits>"}]}
```

Use stable, unique IDs and publish the pack before adding its entry. Each remote entry requires an HTTPS URL, exact size and SHA-256 of the downloadable bytes. Entries replace bundled entries with the same ID in the displayed catalog. The app checks at startup and when the user taps refresh in Downloads; on failure it uses the last successful catalog or the bundled list. Installed downloads remain available offline. Supported kinds are `bible`, `egw`, `hymnal`, `devotional`, `lesson`, and `audio`. An installed package with a changed SHA-256 offers an Update button; replacement is transactional. The public GitHub catalog is `catalog/modules-v1.json` and packs live under `content/<kind>/<filename>`. The app checks the catalog directly.

## Cebuano library

The 19 Cebuano packs and their catalog are published in the public distribution repository. Build and validate using the commands in `docs/EGW_LIBRARY.md`; confirm redistribution rights before publishing. Files in the public repository can be accessed by anyone who discovers its address. Avoid reusing a versioned pack path for different bytes. Reader features and schema changes still require an app update. Downloaded lesson packages take precedence over the online lesson feed for their covered dates. The EGW reader currently exposes English and Cebuano tabs; EGW packages in other languages need a reader change before users can open them.

## Hymnal package (JSON)

Use `kind: "hymnal"`, `format: "json"`. The reader currently supports collection `Hymnal`. Its dedicated language tabs cover English, Filipino, and Cebuano; other languages appear under All. Each collection/language/number must be unique and must not collide with existing bundled or downloaded hymns. Example:

```json
{"schemaVersion":1,"hymns":[{"collection":"Hymnal","number":900,"language_code":"ceb","title":"Example","lyrics":"Verse text"}]}
```

## Devotional package (JSON)

Use `kind: "devotional"`, `format: "json"`. Provide one reading per ISO calendar date. Downloaded readings replace the displayed bundled reading for the same date; dates may not overlap with another downloaded package.

```json
{"schemaVersion":1,"devotionals":[{"date":"2028-01-01","title":"Example","body":"Story","scripture":"John 1:1","verse":"Verse","lesson":"Lesson","question":"Reflection","theme":"Hope"}]}
```

## Public repository generic catalog

Edit `catalog/modules-v1.json` in the public distribution repository after uploading a file under `content/<kind>/<filename>`. Use this shape (replace the placeholder size and hash with the actual values):

```json
{"schemaVersion":1,"modules":[{"id":"devotional-2028","title":"Devotionals 2028","kind":"devotional","format":"json","repositoryPath":"content/devotional/2028-v1.json","expectedBytes":1234,"sha256":"<64 lowercase hex digits>","redistributionApproved":true}]}
```

The app verifies the catalog metadata, exact size, and SHA-256 of every downloadable package. Set `redistributionApproved` only with documented permission. Test the real endpoint and file hashes after publishing. The initial generic catalog is empty.

## Sabbath School lesson package (JSON)

Use `kind: "lesson"`, `format: "json"`. Each entry contains `language`, ISO `start_date` and `end_date` exactly six days apart, a `digest` with seven distinct dated days and nonempty reading text, and a `week` object with the title and optional full text. Use supported study language codes such as `en`, `tl` or `ceb`. A package cannot overlap an existing downloaded lesson in the same language. Updates replace only the same package.

```json
{"schemaVersion":1,"lessons":[{"language":"en","start_date":"2028-01-01","end_date":"2028-01-07","digest":{"days":[{"day":1,"date":"2028-01-01","day_name":"Saturday","key":"Title","opening":"Reading"},{"day":2,"date":"2028-01-02","opening":"Reading"},{"day":3,"date":"2028-01-03","opening":"Reading"},{"day":4,"date":"2028-01-04","opening":"Reading"},{"day":5,"date":"2028-01-05","opening":"Reading"},{"day":6,"date":"2028-01-06","opening":"Reading"},{"day":7,"date":"2028-01-07","opening":"Reading"}]},"week":{"week_title":"Example week","days":[]}}]}
```
