# Changelog

All notable changes to `ozi-ui/core`. The package follows [Semantic Versioning](https://semver.org):
any `2.x` release is a drop-in upgrade for `^2.0`. Plugin versions (e.g. `ozi-editor` 4.9) are
listed where they changed.

## [Unreleased]

## [2.14.0] — 2026-12-02

### Added
- **`OZI.ready(fn)` and `OZI.version` with `@oziScripts`.** Until now both existed only when ozi-ui was loaded
  through `ozi.js` (manual install or CDN); with the Laravel directive there was only the `OZI.isReady` flag. Now
  the `@oziScripts` boot exposes both, with the same behavior as `ozi.js`: `OZI.ready(fn)` calls `fn(OZI)` once the
  boot is done (right away if it already is), callbacks run in order, and one that throws is logged without
  stopping the others. `OZI.version` has the same value in both paths (the `ozi.js` version, `2.2.0`). Useful for
  app code that runs in a module, such as a Vite bundle (`core/ozi-assets-boot.js` 1.2.0,
  `core/ozi-assets-ready.js` 1.1.0).

## [2.13.3] — 2026-12-01

### Fixed
- **Error toast without color on Bootstrap 5.** With the `bootstrap5` theme and no toastr, a `toast` action with
  `level: 'error'` produced the class `text-bg-error`, which Bootstrap does not have (its red is `danger`), so the
  toast showed no color. It now uses `text-bg-danger`; with toastr the level is still `error` (`ozi-actions` 2.0.2).

## [2.13.2] — 2026-12-01

### Fixed
- **Recorded audio on Chrome: timeline and total time.** Chrome's `MediaRecorder` writes webm without a duration,
  so the recorded file reports `duration = Infinity`: the total time showed `0:00`, the progress bar did not move
  and clicking the timeline threw a `TypeError`. The player now falls back to the duration measured while
  recording (`ozi-audio` 4.4.1).
- **Audio icon fallback shown as code.** When an icon SVG failed to load, the fallback was an HTML entity applied
  as text, so `&#9654;` appeared on the button. The fallbacks are now the characters themselves (`ozi-audio` 4.4.1).
- **`ozi:audio-pause` source.** Automatic pauses (another player started, the audio ended, recording started) now
  report `source: 'api'`; a click still reports `'user'` (`ozi-audio` 4.4.1).
- **Radio buttons with the same `name` in two forms.** `ozi-validate` looked for the checked radio in the whole
  page, so a checked radio in one form made a required radio group in another form pass. It now uses the form's
  own group, like the browser (`ozi-validate` 2.3.1).
- **`ozi-autocomplete` after `reload()` or `destroy()`.** `destroy()` left the input's listeners attached, so after
  `reload()` the old instance kept reacting (duplicate remote searches; on blur it rewrote the field). All listeners
  are now removed, and so is the loading class if a search was running. A key containing a quote no longer breaks
  reading its `<script>` options (`ozi-autocomplete` 4.2.1).

## [2.13.1] — 2026-11-30

### Fixed
- **Configuration lost after `wire:navigate`.** Livewire re-runs the `<body>` scripts on navigation and their order
  is not guaranteed. `core/ozi-conf.js` had no singleton guard: when it ran after the `@oziScripts` boot it replaced
  `OziConf` with an empty instance, so `OziConf.get().core.urlBase` went back to `null` (1–2 out of 8 navigations
  in a real app). `core/ozi-integrations.js` had the same problem on every navigation: the plugin/adapter registry
  was emptied, so `ozi:set-value` / `ozi:set-options` (which look the plugin up there) and `OZI.inspect` failed on
  the destination page. Both files now keep the first instance (`ozi-conf` 3.2.1, `ozi-integrations` 1.0.2).
- **`OziConf.init()` did not reset nested settings.** The active configuration shared the `core` / `pluginConf`
  objects with the defaults, so `apply()` rewrote the defaults and the next screen inherited the previous screen's
  `pluginConf` (e.g. `auth.passMin`). Nested plain objects are now copied (`ozi-conf` 3.2.1).
- **`pluginConf.select.imageDimension` and `pluginConf.editor.uicolor` now work.** Both defaults existed in
  `ozi-conf` and nothing read them. The select uses `pluginConf.select.imageDimension` when the element has no
  `data-ozi-select-image-dimension` (`ozi-select` 6.7.1); the editor uses `pluginConf.editor.uicolor` after
  `OZI.conf.components.editor.uicolor` (`ozi-editor` 4.11.1). Defaults are unchanged (`24px`;
  `var(--ozi-color-primary, #3b82f6)`), so nothing changes for apps that never set them. `OZI.inspect` reports
  the origin (`pluginConf` with its `path`).
- **`OZI-W001` in the page language.** The hint for a removed attribute (`data-ozi-copy` / `-paste`: "use Alpine
  recipes") was always in Portuguese, and with `ozi.js` the warnings of the first scan came out entirely in
  Portuguese, because that scan runs before the language is initialized. Both now follow `oziConf({ lang })`
  (`ozi-attrs` 1.2.1, new `OziAttrs.hintText()`).

### Added
- **`OZI-W004` in `php artisan ozi:check --lint`:** an empty or valueless `data-ozi-required` is ambiguous. On
  `ozi-select` and `ozi-autocomplete` its presence makes the field required; on `ozi-editor` and on a plain field
  (`ozi-validate`) it does not. Write `="true"` or `="false"`. Counts as a finding (exit code 1), like the other
  `--lint` warnings. `OZI.inspect` explains the same case on the element (`ozi-inspect` 1.0.1). No plugin changes
  how it reads the attribute in 2.x.

## [2.13.0] — 2026-11-30

### Added
- **`OZI.inspect()`** (browser). `await OZI.inspect(el)` tells what a component really understood: every attribute
  with its effective value and where it came from (`attribute`, `i18n`, `default`, or `pluginConf` when the plugin
  confirms it), the problems on that element (unknown attribute with the right name, an empty boolean that switches
  the option off, plugin not loaded, did not mount, duplicate key, an instance stuck on an element no longer in the
  DOM, the component CSS missing, a Livewire binding outside `wire:ignore`), its state (value, open, options, rules…),
  the active theme and the last `ozi:change` events. `await OZI.inspect()` with no argument lists every component on
  the page, including the ones whose plugin was not loaded. It returns plain JSON (an agent can read it) and, in
  development, also prints a summary. It is read-only and never includes field values (passwords included).
  New `core/ozi-inspect.js`, loaded by `ozi.js` and `@oziScripts`. The 10 plugins gained an `inspect(el)` hook:
  `ozi-select` 6.7.0, `ozi-autocomplete` 4.2.0, `ozi-editor` 4.11.0, `ozi-audio` 4.4.0, `ozi-auth` 4.2.0,
  `ozi-check` 3.1.0, `ozi-search` 4.1.0, `ozi-toggle` 3.1.0, `ozi-validate` 2.3.0, `ozi-loaddata` 5.1.0;
  `ozi-attrs` 1.2.0 (`meta()`, `gone()`), `ozi.js` 2.2.0.

## [2.12.1] — 2026-11-29

### Security
- **`ozi-editor`: content keeps only the editor's own classes.** The sanitizer restored the `class` of any
  element as it came, so HTML from a third party (a direct POST, a paste) could carry the host's layout
  classes, e.g. `class="position-fixed top-0 start-0 w-100 h-100"` on Bootstrap: a layer over the whole page,
  with a link inside. Now only the classes of that editor's `data-ozi-editor-class` (the "Classes" dropdown,
  the only ones the editor writes) survive loading, `setValue`, leaving source mode and pasting; without
  `data-ozi-editor-class`, no class does. Saved content with other classes loses them the next time it is
  opened in the editor (listed in `lastSanitize.removed`). `ozi-editor` 4.10.4, `ozi-editor-sanitize` 1.3.0
  (new option `sanitize(html, { classes })`). Keep sanitizing on the server before rendering.

### Added
- **Laravel Boost guidelines** (`resources/boost/guidelines/core.blade.php`). With [Laravel Boost](https://laravel.com/docs/boost)
  installed, `php artisan boost:install` (or `boost:update`) offers them for `ozi-ui/core`: which component to use, where the
  attribute manifests are, the Livewire binding, and `ozi:check --lint` to verify the views. Checked with Boost 2.10.4.

### Changed
- `ozi:check` and `ozi:upgrade` speak the app's language: `en`, `pt-BR` or `es`, from the Laravel locale with the
  same rule as the JavaScript dictionaries (anything else falls back to English). Until now they always printed
  Portuguese. `--lang=` overrides the locale; `ozi:upgrade` passes it on to the `ozi:check --lint` it runs. The
  warning codes (`OZI-W001`/`W002`/`W003`), file paths and attribute names are the same in every language.

### Fixed
- `ozi:check --lint`: with findings, the summary no longer says "All good!" right above the findings line
  (the command exits with code 1). It now says the installation is OK and then gives the findings.

## [2.12.0] — 2026-11-28

### Added
- **`php artisan ozi:check --lint`.** Reads the Blade views and checks every `data-ozi-*` / `data-zld-*`
  attribute against the plugin manifests (`OZI-W001`, the same registry as the browser warning, with the
  correct name for a typo, renamed attributes and removed ones), and every plugin used in a view against
  what the `@oziScripts([...])` calls load, groups and dependencies included (`OZI-W003`, new). With
  `--lint`, any finding (including `OZI-W002`) makes the command exit with code 1. Without it,
  `ozi:check` is unchanged. Names built in Blade (`data-ozi-{{ $x }}`) and text inside `<script>` are
  not checked.
- **`php artisan ozi:upgrade`.** The step after `composer update ozi-ui/core`: updates the published copy
  in `public/plugins/ozi-ui` with the files that changed (files no longer in the package are listed, never
  deleted; without a published copy there is nothing to copy), lists the versions since the last run
  (from this changelog, security fixes highlighted; the last version is kept in
  `storage/app/ozi-ui.version`) and runs `ozi:check --lint`, returning its exit code. `--dry-run` shows what
  would change; `--no-lint` skips the lint. It never runs composer or touches `config/ozi-ui.php`.
- `core/ozi-attrs.json`: the attribute registry as JSON (generated by `tools/build-manifest.mjs` from
  the manifests and `core/ozi-attrs.js`, checked in CI), read by `ozi:check --lint`.
- `OziAssets::scriptKeysFor(array $only)`: the script keys an `@oziScripts($only)` call loads, with
  groups and dependencies (`null` = everything).

## [2.11.9] — 2026-11-27

### Fixed
- **Livewire: `data-ozi-livewire-options-event` reaches every element using it.** The `Livewire.on`
  listener was registered once per event name and tied to the first element: a second element with the
  same event never got the options, and after a morph (`wire:key`) the options went to the removed element.
- **Livewire: picking the previous value again after a server-side change is sent.** The repeated-value
  guard only tracked what the adapter had sent; after a `setValue` from Livewire (`source: 'api'`), choosing
  the earlier value again counted as "no change" and Livewire kept the server value.
- **Livewire: `ozi:set-value` / `ozi:set-options` accept quotes in the key** (the selector was not escaped
  and threw a `SyntaxError`). `ozi-livewire.adapter` 2.3.1.

### Added
- `integrations/adapters/ozi-livewire.manifest.json` (8 attributes, 2 internal); the OZI-W001 registry for
  `data-ozi-livewire-*` is generated from it. `ozi-attrs` 1.1.7.

## [2.11.8] — 2026-11-27

### Fixed
- **`ozi-auth`: a form without a username field no longer keeps the submit button locked.** The default
  `pluginConf.auth.userCaracter` is 4, so an empty username failed a rule that is not shown in the list or
  the dropdown: every rule looked green and the button stayed disabled (the common e-mail + password form).
  The username rule now applies only when the form has `data-ozi-auth-user`.
- **`ozi-auth`: "must not contain parts of the e-mail" no longer counts the end of the domain.** With
  `john@company.com`, any password containing "com" was rejected. After the first domain label, labels of
  up to 3 letters (`com`, `net`, `org`, `br`...) are ignored; the user name and the domain name are still blocked.
- **`ozi-auth`: `destroy()` re-enables the submit button** (it stayed disabled and the form could not be
  sent). `ozi-auth` 4.1.2.
- **`ozi-password-rules`: the same two fixes** (no `user` → no username rule; same e-mail parts as
  `ozi-auth`, which also split the user name by `_`, `-` and `+`). `ozi-password-rules` 1.1.1.

### Added
- `ozi-auth.manifest.json` (13 attributes, 5 events, 17 keys); the OZI-W001 registry for `auth` is
  generated from it (same list as before). Every plugin with `data-ozi-*` attributes now has a manifest.
  `ozi-attrs` 1.1.6.

### Known issues
- The `ozi-auth` Livewire binding calls a method that does not exist. Use `wire:model` on the inputs
  themselves (they are regular inputs).

## [2.11.7] — 2026-11-27

### Fixed
- **`ozi-audio`: stopping a paused recording no longer counts the pause in its duration.** The timer was
  only adjusted on `recordResume()`, so stopping while paused sent the paused time to the server
  (`duration`) and to `ozi:audio-recorded`.
- **`ozi-audio`: a double click on Record no longer opens the microphone twice.** The recording state only
  turns on after the browser grants the microphone, so a second click in between started a second
  recording and left the first one orphaned.
- **`ozi-audio`: `destroy()` also removes the state classes** (`is-empty`, `is-paused`,
  `ozi-audio--invalid`). A re-init in another mode (recorder → player) kept `is-empty` and the CSS hid the player.
- **`ozi-audio`: `source` is `'api'` for `stopRecord()` and `save()` called from the API**
  (`ozi:audio-recorded`, `ozi:change`, `ozi:audio-saved`, `ozi:audio-save-error`); it was always `'user'`.
- **`ozi-audio`: the widget has an accessible name.** The root gets `role="group"` and `aria-label`
  ("Audio player" / "Audio recorder", in the page language) unless the app already set one. `ozi-audio` 4.3.1.
- **`OZI-W001`: `data-ozi-audio-preview` (removed in 2.2) now warns.** The hand-written registry still
  accepted it. `ozi-attrs` 1.1.5.

### Added
- `ozi-audio.manifest.json` (10 attributes, 12 events, 24 keys); the OZI-W001 registry for `audio` is
  generated from it.

### Known issues
- The `ozi-audio` Livewire binding sends the recorded `File` as its value, which `wire:model` cannot carry.
  Use `data-ozi-audio-save-url` and listen to `ozi:audio-saved` to notify your component.

## [2.11.6] — 2026-11-27

### Fixed
- **`ozi-toggle`: content hidden by CSS now opens.** Showing only cleared the inline `display`, so content
  hidden by a class (`display: none`) or by the `hidden` attribute never appeared (the jQuery-based v1
  opened it). If CSS still hides it, `display: block` is used. A class with `!important` (Bootstrap's
  `.d-none`) still wins.
- **`ozi-toggle`: labels and ARIA are right on page load.** With `ozi.js` the initial sync never ran
  (both the `-show` and `-hide` labels were visible until the first click), and the state was read from
  the trigger labels instead of the content, so content open at start had `aria-expanded="false"`.
- **`ozi-toggle`: `aria-controls` points to real ids** (those of the contents that have one); it held the
  group name, which is not an element id.
- **`ozi-toggle`: `source` is `'api'` for API calls** (`open`, `close`, `toggle` and the `oziToggle*`
  aliases), as the event contract says; it was always `'user'`. Clicks stay `'user'`. `ozi-toggle` 3.0.1.
- **`ozi-toggle` Livewire binding: the value is no longer always `false`.** The adapter calls
  `getValue(instance)` without the element, and the instance was the shared singleton. The trigger is now
  the instance; `setValue("false")` closes. `ozi-toggle.plugin.js` 3.0.1.

### Added
- `ozi-toggle.manifest.json` (6 attributes, 3 events); the OZI-W001 registry for `toggle` is generated from
  it (same list as before). `ozi-attrs` 1.1.4.

## [2.11.5] — 2026-11-27

### Security
- **`ozi-search`: highlighted item text is no longer parsed as HTML.** The highlight built the marked
  term as a string and inserted it with `innerHTML`, so an item whose text was escaped by Blade
  (`{{ $name }}`) but contained `<img src=x onerror=...>` became a real element and ran the script when
  the term was highlighted. The `data-ozi-search-highlight` class was also inserted raw (a quote opened a
  new attribute). The highlight is now built from text nodes and a `<span>` (`textContent`,
  `className`). **Upgrade if you use `data-ozi-search-highlight` on user-provided text.** `ozi-search` 4.0.1.

### Fixed
- **`ozi-search`: items are no longer rebuilt on every keystroke.** Clearing the previous highlight
  rewrote each item's `innerHTML` from a copy taken on the first search, even with highlight off: a
  checkbox inside an item was unchecked, text typed in an input was lost, button listeners died, and
  content updated after the first search (Livewire) went back to the old one. Now only the highlight
  marks are unwrapped.
- **`ozi-search`: `setItems()` fills the list again after an empty list.** With no item left it could not
  find the container and did nothing; the container is now remembered per input.
- **`ozi-search`: removed the unused keys `search.minCharsMessage` and `search.noResultsMessage`** (no
  screen ever showed them).

### Added
- `ozi-search.manifest.json` (9 attributes, 1 event, 4 keys); the OZI-W001 registry for `search` is
  generated from it (same list as before). `ozi-attrs` 1.1.3.

## [2.11.4] — 2026-11-27

### Fixed
- **`ozi-loaddata`: `data-zld-destiny-append` and `data-zld-destiny-before` now work in HTML.** Both were
  documented but only read from the JavaScript call (`oziLoadData({...})`): in markup the response always
  replaced the target, and a second send to the same target cancelled the first ("load more" lost data).
- **`ozi-loaddata`: `data-zld-log="yes"` (or `on`) no longer breaks the click.** The value went through
  `JSON.parse`, threw a `SyntaxError` and nothing was sent. It now accepts `true`, `1`, `on` and `yes`
  like the other on/off attributes.
- **`ozi-loaddata`: error alerts follow the page language.** "Erro ao carregar.", "Não foi possível
  carregar." and the other alerts were fixed Portuguese strings. They now come from `loadData.*`
  (pt-BR, en, es). The unused keys `loadData.sending` and `loadData.success` were removed (no screen ever
  showed them). `ozi-loaddata` 5.0.3.
- **`ozi-check`: a group name with quotes no longer breaks the page.** The name went into a CSS selector
  unescaped; `querySelectorAll` threw and, since `refresh()` walks every group, no group synced.
- **`ozi-check`: `refresh()` with the switch off keeps the group checkbox.** The tristate only counted
  enabled items, and with the switch off none is, so the group was cleared.
- **`ozi-check`: `source` in `ozi:check-change` is `'api'` for API calls** (`setAllItems`,
  `setGroupEnabledState`), as the event contract says; it was always `'user'`. Clicks stay `'user'`.
- **`ozi-check`: `detail.group` is back** in `ozi:check-change` (the docs list it). `ozi-check` 3.0.1.
- **`OZI-W001`: `data-ozi-check-enabled` and `data-ozi-check-all` warn again**, with the new name
  (`-switch`, `-group`). Both were removed in 2.x but the registry still accepted them. `ozi-attrs` 1.1.2.

### Added
- `ozi-check.manifest.json`; the `OZI-W001` registry for ozi-check is generated from it.
- `ozi-loaddata.manifest.json`, the first manifest with its own prefix (`data-zld-*`). It stays out of the
  `OZI-W001` registry, which only scans `data-ozi-*`. The manifest leaves out `data-zld-file`, which is in
  the docs but no code reads it.

### Changed (tooling)
- `tools/build-manifest.mjs`: accepts `"prefix"` and `"langNamespace"` in a manifest. Its comment
  stripper now recognises regex literals: before, the quotes in `/[&<>"']/g` hid the rest of
  `ozi-loaddata.js` from the drift check. The four existing manifests were not affected.

### Known issue
- The Livewire integration file for `ozi-check` (`data-ozi-livewire-model` on the items) does not sync
  the value. Use `wire:model` on the checkboxes instead; a working integration is planned for 3.0.

## [2.11.3] — 2026-11-27

### Fixed
- **`ozi-editor`: a required editor now blocks the form.** Neither `data-ozi-required="true"` nor
  `data-ozi-editor-required="true"` blocked an empty submit: the adapter ignored the generic attribute and
  the `ozi-validate` submit gate only sees fields marked with `data-ozi-required`. Both now work.
  `ozi-editor` 4.10.3. Note: the editor's on/off attributes still need `="true"`; written empty they are
  ignored (presence alone will turn them on in 3.0).

### Added
- `ozi-editor.manifest.json`: the `ozi-editor` attribute reference on oziui.com is now generated from it
  (it was missing 8 attributes, including `counter`, `upload-url` and the per-breakpoint toolbars).
  `OZI-W001` now suggests `data-ozi-editor-counter` and no longer suggests the internal
  `data-ozi-editor-type`. `ozi-attrs` 1.1.1.
- `ozi-validate.manifest.json`: the `ozi-validate` page now documents `data-ozi-required` and
  `data-ozi-required-message` (read by the validate) next to its own attributes.

## [2.11.2] — 2026-11-26

### Fixed
- **`ozi-autocomplete`: a required field now blocks the form.** The submit gate of `ozi-validate` only sees
  fields marked with `data-ozi-required`, and the autocomplete only read `data-ozi-autocomplete-required`,
  so neither attribute blocked an empty submit. Both now work (same fix as `ozi-select` 6.5.1).
- **`ozi-autocomplete`: default texts follow the page language.** "No results", "Searching...",
  "Required field" and "Value already selected" were fixed English strings. They now come from
  `autocomplete.empty`, `autocomplete.searching`, `common.required` and `autocomplete.uniqueMessage`.
  Your `-msg-*` and `-*-message` attributes still win. `ozi-autocomplete` 4.1.2.

### Added
- `ozi-autocomplete.manifest.json`: the attribute reference for `ozi-autocomplete` on oziui.com is now
  generated from it, and CI checks it against the code. The check also fails when a plugin declares an
  i18n key its JavaScript never reads.

## [2.11.1] — 2026-11-26

### Fixed
- **`ozi-select`: screen-reader labels follow the page language.** The clear button, the open button and
  the × on each tag had fixed Portuguese `aria-label`s ("Limpar seleção", "Abrir opções", "Remover …").
  They now use `select.clearSelection`, `select.openOptions` and `select.removeItem` (pt-BR/en/es).
  `ozi-select` 6.6.6.
- **`ozi-validate`: the error message matches the cause.** A filled but invalid field used to say
  "Required field". A malformed email now shows `common.email` ("Enter a valid email address."), and a
  filled value outside `minlength`/`maxlength`/`min`/`max` shows `common.invalid` ("Invalid value.").
  Empty fields still show `common.required`, and `data-ozi-required-message` still wins in every case.
  `ozi-validate` 2.2.3.

### Changed
- **`@oziStyles([...])` always emits `ozi-reset.css`**, first, also when you pass a list of keys (the
  plain `ozi.js` setup always did). Without it the same component had a different `box-sizing` in Blade
  and in plain PHP. The reset only targets elements with an `ozi-*` class.

## [2.11.0] — 2026-11-26

### Added
- **Plugin manifest (`ozi-select` first).** `components/ozi-select/ozi-select.manifest.json` lists every
  `data-ozi-select-*` attribute (type, accepted values, default, description in pt-BR/en/es), the events,
  the i18n keys and the dependencies. It is the single source for the attribute reference on oziui.com
  and for the `OZI-W001` registry. `tools/build-manifest.mjs --check` runs in CI and fails if the code
  reads an attribute, emits an event or uses an i18n key the manifest does not declare, or the reverse.
  The other plugins get a manifest in later releases.

### Changed
- `OZI-W001`: `data-ozi-select-footer` (the footer `<template>`) is now treated as an author attribute,
  so a typo near it gets suggested. `ozi-attrs` 1.1.0; no plugin JS changed.

## [2.10.8] — 2026-11-25

### Fixed
- **`ozi-auth`: the "N left" counter now counts to the configured minimum.** It counted to a fixed 8.
  The default minimum (`pluginConf.auth.passMin`) is 12, so every form without `data-ozi-auth-pass-min`
  showed no "left" hint at 9 characters while the length rule was still failing.
- **`ozi-auth`: the rule list is built with DOM nodes and `textContent`.** The title, rules and summary
  were HTML strings set with `innerHTML`, using the translated texts; a dictionary registered by the app
  with tags became elements.
- `ozi-auth` 4.1.1 only. `result.passMin` is added to the `ozi:auth-change` detail, next to `passLen`.

## [2.10.7] — 2026-11-25

### Fixed
- **`ozi-audio`: forced dark and system dark now match.** The two dark blocks of `ozi-audio.css`
  disagreed. Forced dark (`[data-ozi-theme="dark"]`) used `--ozi-color-gray-400`, which the inverted
  dark scale turns into `#6b7280` (card text at 3.04:1). System dark used fixed colors that ignored the
  theme, with dark-gray secondary text on the dark card. Both now use `gray-500`/`gray-600`.
- **`ozi-search`: the current page number follows the theme.** It was fixed `#fff`; it now uses
  `var(--ozi-color-white, #fff)`, like the primary button. In light mode nothing changes. In dark mode,
  a theme needs a light primary to contrast with the background, and fixed white text disappeared on it.
- `ozi-audio.css` 1.2.1 and `ozi-search.css` 1.0.3 only. No JS changed.

## [2.10.6] — 2026-11-25

### Fixed
- **`clarity` skin no longer recolors the whole app.** `themes/clarity/tokens.css` declared
  `--ozi-color-primary` under `:root[data-ozi-skin~="clarity"]`, a stronger selector than `:root`. With
  the skin on, 26 tokens outside `ozi-audio` turned blue (select and auth focus, editor highlight…), and
  the app's brand color (`:root { --ozi-color-primary: … }`, 2.10.3) could not win without `!important`.
  The skin now sets only `--ozi-audio-*` tokens; the audio player looks exactly the same.
- `themes/clarity/tokens.css` 1.1.1 only. No JS or component CSS changed.

## [2.10.5] — 2026-11-25

### Fixed
- **Custom theme template: copying it no longer breaks the components.** `themes/_template/tokens.css`
  and `themes/_template/template-theme.css` declared every token with an empty value
  (`--ozi-color-primary: ;`), while the README said undeclared tokens fall back to the `default` theme.
  An empty custom property does not fall back: it wins over the `var()` fallback and the property drops
  to its initial value (black text, missing borders). Linking the template unedited changed 172 tokens.
  The 97 declarations now ship commented out: uncomment only what your theme changes.
- If you copied the template before 2.10.5, delete the token lines you left without a value.
- Template files only. No JS, component CSS or ready-made theme changed.

## [2.10.4] — 2026-11-23

### Fixed
- **`bootstrap5` theme: the `ozi-select` control no longer stacks.** `themes/bootstrap5/overrides.css`
  set `display: block` on `.ozi-select-control`, which overrode the component's flex layout and put the
  icon, the value and the actions on separate lines (96px tall instead of ~42px). Only the
  autocomplete `<input>` keeps `display: block`. The `tailwind` theme had the same defect, fixed in
  its 1.0.1.
- **`bootstrap5` theme: the invalid border now shows.** The theme's class map marks invalid fields with
  `is-invalid`, but no rule styled it on `ozi-select`, `ozi-autocomplete` or `ozi-editor` (Bootstrap only
  styles `.is-invalid` together with `.form-control`/`.form-select`). The border turns red, with a red
  focus ring.
- **`tailwind` theme: the invalid border now shows.** The class map marks invalid fields with the
  `border-red-500` utility, which lost to the component and theme borders loaded after Tailwind.
  `ozi-select`, `ozi-autocomplete` and the `ozi-editor` frame stayed gray.
- CSS only, in the theme files you link by hand (`themes/bootstrap5/overrides.css` 1.0.3,
  `themes/tailwind/overrides.css` 1.0.3). With `@oziStyles` alone, nothing changes.

## [2.10.3] — 2026-11-23

### Fixed
- **White-label: the app's brand color now reaches every component.** Changing only
  `--ozi-color-primary` used to leave the focus ring, the highlight and selected-option backgrounds,
  the `ozi-search` active page and most dark-mode highlights blue. They now derive from the primary
  color with `color-mix()` (8% with white in light mode, 15% translucent in dark mode). One line after
  `@oziStyles` is enough, with no `!important`:
  `<style>:root { --ozi-color-primary: #e11d48; }</style>`.
  CSS only, no JavaScript changed: `ozi-select.css` 1.6.3, `ozi-editor.css` 2.8.2,
  `ozi-autocomplete.css` 3.0.4, `ozi-auth.css` 3.0.2, `ozi-search.css` 1.0.2, and the `default`,
  `tailwind` and `bootstrap5` theme files.
- Without a primary color set, the colors are the same blue as before (the light highlight differs by
  one level, `#eff6ff` → `#eff5fe`).
- `ozi-select`: the selected group header stayed light (`#eff6ff`) in dark mode. In system dark mode,
  `ozi-editor` and `ozi-autocomplete` used a fixed `#60a5fa` for the active color.

### Changed
- **Visible only with a linked theme file:** the `ozi-search` active page now uses the theme's primary
  color (`#3b82f6` in `default`; it was a fixed `#0d6efd`). With `@oziStyles` alone, nothing changes.

## [2.10.2] — 2026-11-23

### Fixed
- `ozi-select` 6.6.5: with `data-ozi-select-multiple-group`, the group header now shows the
  `is-group-selected` (all checked) and `is-group-partial` (some checked) states. They were computed
  against a list that had just been cleared, so they never appeared.

- `ozi-select` 6.6.5: `data-ozi-select-submit-mode="value"` now sends only the value, and
  `data-ozi-select-submit-extra` adds the listed option fields (`subLabel,image` → `name_subLabel`,
  `name_image`). Both were read and ignored since 1.0.0. The default mode (`value-label`) is unchanged:
  it still sends every simple field of the option.

### Changed
- **Possible impact:** if you already set `submit-mode="value"`, the form now receives only the value
  (no more `name_label` and the other fields), as the documentation always said.
- `ozi-select` 6.6.5: screen readers now announce arrow-key navigation (`aria-activedescendant` on the
  combobox and the search field, an `id` on each option). The option list is built in a
  `DocumentFragment` and inserted once. Form submission, events and the JS API are unchanged.

## [2.10.1] — 2026-11-22

### Fixed
- Pages in Spanish no longer log `[OZI:lang] use("es"): dicionario nao registrado`: `ozi-lang` 1.0.2
  ships a base `es` dictionary, like pt-BR and en.
- `ozi-editor` 4.10.2: the Markdown source button no longer logs `t("editor.source.md"): chave nao
  encontrada` and is now labelled in the page language (it was always "Markdown source"). The
  translation key is now `editor.sourceMd`.

## [2.10.0] — 2026-11-22

### Added
- **Unknown attribute warning (`OZI-W001`).** A `data-ozi-*` attribute that no plugin reads now logs a
  console warning with the correct name: `data-ozi-select-requierd` → "Did you mean
  `data-ozi-select-required`?". It also catches a typo in the plugin name (`data-ozi-selcet`),
  `data-ozi-editor` without `-html`/`-md`, remote-search names without `zld-`
  (`data-ozi-autocomplete-url`) and attributes removed in 2.0 (`data-ozi-copy`, `data-ozi-paste`).
  New core file `core/ozi-attrs.js` (`OZI.attrs`: `scan`, `isKnown`, `suggest`, `enabled`, `known`).
- **Unknown key warning (`OZI-W002`).** An unknown key in `@oziScripts([...])` or `@oziStyles([...])`
  used to be dropped silently. It now warns, with a suggestion (`'ozi-validate'` → `'validate'`). The
  page never breaks: the other keys load as before.
- `php artisan ozi:check` lists unknown `@oziScripts`/`@oziStyles` keys found in your views, with file
  and line (warning only; the exit code does not change).
- `oziConf({ warnUnknown: true | false })` forces the warnings on or off.

### Changed
- Warnings appear **only in development**: with `@oziScripts` they follow `APP_DEBUG` (the boot tag
  now carries `data-ozi-debug`); standalone (`ozi.js`) they are on for `localhost`, `127.0.0.1`,
  `*.test`, `*.local` and `file://`. With `APP_DEBUG=false`, `OZI-W002` goes only to the Laravel log.
- `ozi.js` 2.1.0 (`OZI.version` is now `2.1.0`), `ozi-conf` 3.2.0, `ozi-assets-boot` 1.1.0.

## [2.9.6] — 2026-11-22

### Security
- The same CSRF issue fixed in `ozi-select` 6.6.4 also existed in three more places, which sent the
  session token to any URL, including another domain or `//host`:
  - `ozi-autocomplete` 4.1.1: remote search (`X-CSRF-TOKEN` header and `_token` in the body) to
    any `data-ozi-autocomplete-zld-url`;
  - `ozi-suggest` 2.0.1: the shared remote searcher (header) to any `url`;
  - `ozi-editor` 4.10.1: image upload (header, together with the file) to any
    `data-ozi-editor-upload-url`.

  All five places in the package that read `<meta name="csrf-token">` now send it only to the same
  origin. Requests to your own application are unchanged.

## [2.9.5] — 2026-11-22

### Security
- `ozi-select` 6.6.4: remote search sent the CSRF token (`X-CSRF-TOKEN` header and `_token` in the
  body) to any `data-ozi-select-zld-url`, including another domain or `//host`, handing the session
  token to third parties. It is now sent only to the same origin, with the same rule as
  `ozi-loaddata` 5.0.2. Searches against your own application are unchanged.

## [2.9.4] — 2026-11-19

Closes the security audit of `ozi-select`, `ozi-loaddata`, `ozi-actions` and `ozi-auth`. Each one
now has an attack page that runs real payloads in CI.

### Security
- `ozi-loaddata` 5.0.2: the CSRF token (`X-CSRF-TOKEN` header and `_token` in the body) was sent to
  any `zldUrl`, including another domain or `//host`, handing the session token to third parties.
  It is now sent only to the same origin.
- `ozi-loaddata` 5.0.2: the server's `json.message` (a Laravel 422 often echoes what the user typed)
  was inserted as HTML in the error alert and could run script. It is now escaped.
- `ozi-loaddata` 5.0.2: the debug error page (`#logErrorLaravelOzi`) was written into a same-origin
  iframe, where a reflected `<img onerror>` ran with access to the page. The iframe is now sandboxed
  and receives the HTML through `srcdoc`.
- `ozi-actions` 2.0.1: toast messages went to `innerHTML`, so a message such as "Client *<name>*
  saved" ran a malicious name (stored XSS). The message is now text; HTML requires `html: true` in
  the payload. `toastr` receives the message escaped.
- `ozi-actions` 2.0.1: the `redirect` action accepted `javascript:` URLs, even disguised with a TAB.
  It now accepts only http(s) or relative URLs and warns in the console otherwise.

### Changed
- **Possible impact:** a backend that sends HTML in a toast on purpose now sees it escaped and must
  add `html: true` to the action payload.

### Fixed
- `ozi-select` 6.6.3: creating an option whose text contained `$&` or `$'` displayed the wrong
  label. No injection was found in the audit.

### Notes
- `ozi-auth`: no issue found. With debug on, the password does not reach browser storage, DOM
  attributes, console logs, event details or the URL, and typed HTML is not rendered.
- The `eval` action is unchanged by design: it runs code from your own server. Never build an
  `eval` action from user data.

## [2.9.3] — 2026-11-19

### Security
- `ozi-editor-sanitize` 1.2.2 fixes three XSS issues in the `ozi-editor` HTML sanitizer, found
  in an audit against known XSS payloads. **Everyone using `ozi-editor` should update.** Clean
  content is sanitized exactly as before.
  - HTML was parsed in the page's own document, so a discarded `<img>`, `<video>` or `<audio>` still
    loaded and its `onerror` ran while the sanitizer worked. Content saved through a direct request
    could run script for whoever opened it in the editor. Parsing now happens in an inert document.
  - The children of a removed wrapper tag (for example `<font>` or an `<a>` with an unsafe link)
    were moved up without being cleaned, so their event attributes survived. They are now cleaned
    before being kept, and SVG/MathML elements are always unwrapped.
  - Link and image URLs were checked with a regular expression that accepted `java<TAB>script:`
    and similar forms. The scheme now comes from the browser's own URL parser.

## [2.9.2] — 2026-11-18

### Security
- `ozi-loaddata` 5.0.1: the CSRF `_token` no longer goes into the URL. In `window` mode and in
  `page` mode with GET it was sent in the query string, where it ends up in browser history,
  server logs and the `Referer` header. It is now sent only in the body of non-GET requests,
  including a `_token` collected from an `@csrf` field inside the collected group.

### Fixed
- `ozi-loaddata` 5.0.1: `zldFormClear` now clears the fields only when the response is ok. Before
  this, a network error or a 422 also cleared them and the user lost what they had typed.
- `ozi-loaddata` 5.0.1: when the destination is replaced (no append/before), a new request to the
  same destination aborts the previous one, so a slow old response can no longer overwrite a newer
  one. The aborted call resolves with `aborted: true` and renders nothing.
- `ozi-loaddata` 5.0.1: calling `oziLoadData()` from JavaScript no longer leaves an empty `<span>`
  in the `<body>` on every call.
- `ozi-loaddata` 5.0.1: when validation blocks a request with `zldFormBusy`, the button's
  `aria-disabled` and `data-zld-busy` now match its visual state again.
- `ozi-loaddata` 5.0.1: files in `page` mode with POST are sent as a real file field (multipart)
  instead of the text `[object File]`. Where files can't be sent (`window`, `page` with GET), a
  console warning says so instead of dropping them silently.

## [2.9.1] — 2026-11-18

### Fixed
- `ozi.js`: `OZI.hooks` now exists before the boot as a queue with the same shape as the real
  hooks, instead of an empty object. Before this, a plugin that ran before the boot (for example
  after a Livewire `wire:navigate`) threw `Cannot read properties of undefined (reading 'register')`
  or silently skipped its re-render hook. Queued registrations are applied when the boot connects
  the real hooks.
- `ozi-editor-sanitize` 1.2.1: newer Chrome versions expand `border:none` into explicit
  `border-image-*` defaults. The `ozi:editor-sanitized` report counted them as lost formatting,
  so the event fired for nothing. Default values from shorthand expansion are no longer reported.
  The sanitized HTML is unchanged.

## [2.9.0] — 2026-11-18

### Added
- `ozi-editor` 4.10.0 / `ozi-editor-sanitize` 1.2.0: `data-ozi-editor-sanitize="email"` keeps
  the inline styles an email body needs: `<div>` blocks, padding, margin, borders, border radius,
  fonts, widths, and layout table attributes. Every value is checked by its format, and `url()`,
  `calc()`, `position`, `z-index` and event attributes are still removed. The default profile is
  unchanged.
- `ozi-editor` 4.10.0: new `ozi:editor-sanitized` event. It fires when content loaded into the
  editor (on init, through `setValue()`, or when leaving source mode) loses something to the
  sanitizer. The `removed` list in the event says what was dropped. Before this, the loss was
  silent until the first keystroke saved the cleaned version. The last report is also available
  as `instance.lastSanitize`.

### Changed
- `ozi-helpers` 1.2.0: SVG icons are cached per URL, and the editor and audio plugins load all
  their icons from one `svg/icons.json` file instead of one request per icon. On a page with two
  editors the icon requests drop from 28 to 1. Single `icon-*.svg` files are still shipped and used
  as a fallback. Set `core.iconBundle: false` to load the single files only.

## [2.8.2] — 2026-11-18

### Fixed
- `ozi-select` 6.6.2 (CSS 1.6.2): completes the 2.8.1 narrow-label fix. With a wider font (for
  example the default font on Linux) the count was still clipped by a few pixels. The minimum
  space now scales with the font, and the gap after the icon shrinks together with the icon.

## [2.8.1] — 2026-11-17

### Fixed
- `ozi-select` 6.6.1 (CSS 1.6.1): in fixed-label mode (`data-ozi-select-multiple-label` with
  `data-ozi-select-multiple-count`), a narrow select with an icon showed only the count; the label
  shrank to nothing. Now the icon gives up its space first, the label keeps at least a couple of
  characters with an ellipsis, and the count never overlaps the clear button. Other modes are
  unchanged.
- `ozi-select` CSS 1.6.1: the dropdown scrollbar stayed white in dark mode. It now follows the
  select's border color, through the new `--ozi-select-scrollbar-color` token (dark only; light
  mode keeps the native scrollbar).

## [2.8.0] — 2026-11-17

### Added
- Follow the app's own theme: `oziConf({ themeMode: 'app' })` or `<html data-ozi-theme-mode="app">`.
  The new `core/ozi-theme.js` reads the app's theme and sets `data-ozi-theme="light|dark"` on
  `<html>`, which every ozi-ui stylesheet already understands. It checks Bootstrap's
  `data-bs-theme`, then Tailwind's `dark` class, then the brightness of the page background, so
  apps with their own dark mode (e.g. `body.dark-mode`) need no extra code. It re-checks when the
  app switches themes. Exposed as `OZI.theme` (`setMode()`, `mode()`, `current()`, `refresh()`).
- `themeMode: 'light' | 'dark'` now work. The option was declared but had no effect.
- `ozi-select` CSS 1.5: built-in dark colors, like the other components. Before, the select only
  turned dark when a theme `dark.css` was linked, so its list stayed white in dark apps.
- `ozi-select` 6.6: checkboxes in multiple mode. `data-ozi-select-check` draws a checkbox on each
  option. `data-ozi-select-check="all"` starts with every option checked (options without
  `selected`; `selected: false` stays unchecked), turns the clear button into "Select all" and,
  with `data-ozi-select-multiple-count`, shows "All" instead of the number. New translation keys
  `select.selectAll`, `select.allCount`, `select.allSelected`.
- Livewire adapter 2.3: `data-ozi-livewire-call="method"` (with optional
  `data-ozi-livewire-args='["first-arg"]'`) calls a component method on every user change, with the
  arguments followed by the value, so no hand-written `ozi:change` listener is needed.
  `data-ozi-livewire-defer` makes `data-ozi-livewire-model` update without a server round-trip
  (`set(prop, value, false)`), useful for the editor, which changes on every keystroke.

### Fixed
- `@oziScripts` with Livewire `wire:navigate`: on a page reached from a page without ozi-ui, the
  inline boot script ran before the core files had loaded. `OZI.hooks` was left empty (errors
  `Cannot read properties of undefined (reading 'register')`), `OZI.conf` stayed null, translations
  were not loaded and `oziConf()` calls in the Blade view were dropped. The boot now lives in
  `core/ozi-assets-boot.js` and `core/ozi-assets-ready.js`, which load in order with the other
  scripts; `oziConf()` calls made before the boot are queued and applied.
- `ozi-select` 6.6: when two elements on a page share the same `data-ozi-select` key, the second
  one is not initialized. This used to happen silently; it now logs a console warning.
- `ozi-select` 6.5.2: an open select did not close when another select was clicked, or when
  clicking inside a container that stops event propagation (e.g. a modal with `wire:click.stop`).
- `ozi-validate` CSS: the dark icons were used whenever the OS was dark, even with
  `data-ozi-theme="light"`; there was also no `data-ozi-theme="dark"` rule.
- `ozi-check` CSS: the dark-mode rule was invalid CSS and browsers ignored it.

### Unchanged by default
- With no configuration, `themeMode` stays `'auto'` and ozi-ui follows the OS as before. The only
  visible difference is the select, which now goes dark with the OS like the editor and
  autocomplete already did.

## [2.7.2] — 2026-11-15

### Fixed
- `ozi-select` 6.5.1: `data-ozi-required` now makes a select required. Only
  `data-ozi-select-required` worked, so a select marked the way the `ozi-validate` docs show was
  submitted empty with no error. A required select is now also seen by the `ozi-validate` submit
  gate, which emitted `ozi:validate-ready` while the select itself blocked the submission.
- `ozi-select` 6.5.1: in multiple mode the dropdown closed after every click on an option.
- `ozi-validate` 2.2.2: the submit gate now moves focus into the first invalid component instead of
  its non-focusable root element.
- `ozi-editor` 4.9.2: a popover limited by the viewport height no longer runs past the bottom of the
  screen when the page does not load the ozi reset stylesheet. The image alignment buttons show
  their icons again (`ozi-editor.css` 2.8.1).

## [2.7.1] — 2026-11-01

### Fixed
- `LICENSE` was an empty file in every release up to 2.7.0. It now contains the MIT license text
  that `composer.json` and the README already declared.
- README: lists the plugin keys, shows how to load and style `ozi-validate`, adds a required-select
  example and gives the full path of the theme template. Gaps found by installing the package on a
  clean Laravel app using only the README.

## [2.7.0] — 2026-10-01

### Added
- `ozi-select` 6.5: fixed label and counter for multiple selects.
  `data-ozi-select-multiple-label="Seller"` always shows that text on the button instead of
  chips, and `data-ozi-select-multiple-count` adds the number of selected items. New translation
  key `select.selectedCount` (en, pt-BR, es).

### Fixed
- `ozi-validate` 2.2.1: a required component without `name`/`id` (e.g.
  `<div data-ozi-select="team" data-ozi-required="true">`) was silently skipped, so the form was
  submitted with it empty. It is now validated and reported by its key (`team`).
- `ozi-loader` 1.0.2: theme stylesheets (`themes/<theme>/*.css`) lost the cascade to plugin CSS
  injected later in standalone mode. Plugin CSS is now inserted before the first theme stylesheet.
- `ozi-editor` 4.9.1: popovers did not open when the toolbar was scrolled out of view (long
  documents); scrolling inside a popover no longer repositions or closes it.

### Changed
- Bundled Markdown files follow one naming pattern (`ozi-<name>.CHANGELOG.md` /
  `ozi-<name>.README.md`); `core/md/coi-conf.README.md` is now `ozi-conf.README.md`.

## [2.6.2] — 2026-10-01

### Fixed
- `@oziScripts` now emits the translation files when assets are served from the package (no
  `vendor:publish`). Since 2.1.0, apps installed with `composer require` alone got no dictionaries
  and every plugin text fell back to its built-in default.

### Added
- Test suite in the repository: PHPUnit via Orchestra Testbench (PHP 8.2–8.4 × Laravel 10–13) and
  34 browser acceptance pages in headless Chrome, both on GitHub Actions.
- README with examples and screenshots, `CONTRIBUTING.md`, `SECURITY.md`, issue templates.

## [2.6.1] — 2026-09-30

No code changes.
- Smaller dist: `.gitattributes` keeps CI and IDE files out of `vendor/`.
- Author metadata in `composer.json`.
- Continuous integration on PHP 8.2–8.4 × Laravel 10–13.

## [2.6.0] — 2026-09-23

### Added
- `@oziScripts` resolves plugin dependencies: `@oziScripts(['editor'])` also loads the validator
  and the sanitizer the editor needs. Tags are emitted in canonical load order.
- `php artisan ozi:check` detects drift in plugin dependencies.

### Fixed
- `php artisan route:cache` no longer runs out of memory because of the asset route.
- Livewire adapter for `ozi-editor` binds `data-ozi-livewire-model` on `data-ozi-editor-html` /
  `-md` textareas.

### Changed
- The order of emitted `<script>` tags is now the canonical load order, not the order the keys
  were typed. No key is removed.

## [2.5.0] — 2026-09-21

### Added
- `ozi-editor` 4.8: table tool with an insert grid and row/column editing.
- `ozi-editor` 4.9: list indentation (`indent` / `outdent`, Tab / Shift+Tab), also in Markdown.

### Fixed
- Editor focus ring and active-state colors when no theme tokens are linked.
- `justify` disabled in Markdown mode; heading icons (`h1`–`h6`) no longer 404.

## [2.4.0] — 2026-09-11

### Added
- `ozi-editor` 4.2–4.7: strike, justify, quote, horizontal rule, undo/redo, word count, links,
  text color and highlight, paste as plain text, images (URL and upload), image alignment and
  free positioning, responsive toolbar (collapse and scroll modes).
- `ozi-select` 6.4: per-option action buttons (`ozi:option-action`), opt-in `labelHtml`.
- New internal module `ozi-editor-sanitize`, required by the editor.

### Security
- `ozi-select` 6.3.1: option `label` / `subLabel` are rendered as text, not HTML.

## [2.3.1] — 2026-08-24

### Added
- `ozi-select` 6.3: creatable mode (add an option from the search text, `ozi:select-create`).
- `ozi-validate` 2.2: submit gate (`data-ozi-validate` on the submit button), which also blocks
  Livewire's `wire:submit` while the form is invalid.

## [2.3.0] — 2026-08-24

### Added
- `ozi-audio` 4.3: pause / resume recording and the `clarity` skin.

Note: 2.3.0 shipped without the select and validate changes announced for it; they are in 2.3.1.

## [2.2.0] — 2026-08-20

### Added
- `ozi-audio` 4.2: three-step recorder with review before saving.
- Per-instance debug flag `data-ozi-{plugin}-log` (audio, select, autocomplete, editor).
- `ozi-select` 6.2: action footer inside the dropdown (`ozi:select-footer`, Livewire call support).

## [2.1.2] — 2026-08-19

### Fixed
- `ozi:check` understands assets served from the package route and stops reporting false
  "not published" errors.

## [2.1.1] — 2026-08-19

### Fixed
- `ozi-audio`: missing translations and a stable time display; flat skin with the ozi accent color.

## [2.1.0] — 2026-08-19

### Added
- Fallback route that serves assets straight from the package: `composer require` is enough,
  `vendor:publish` becomes a production optimization.
- Config is merged from the package, no publish needed.
- `php artisan ozi:check` is registered.

## [2.0.0] — 2026-08-02

Version 2: every plugin rewritten in plain JavaScript, no jQuery, zero runtime dependencies.
A v1 compatibility ramp (jQuery shims, `zld*` aliases) is included and opt-in. `ozi-copy` and
`ozi-paste` were discontinued. See the [migration guide](https://oziui.com/en/docs/migration).

[Unreleased]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.13.3...HEAD
[2.13.3]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.13.2...v2.13.3
[2.13.2]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.13.1...v2.13.2
[2.13.1]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.13.0...v2.13.1
[2.13.0]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.12.1...v2.13.0
[2.12.1]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.12.0...v2.12.1
[2.12.0]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.11.9...v2.12.0
[2.11.9]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.11.8...v2.11.9
[2.11.8]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.11.7...v2.11.8
[2.11.7]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.11.6...v2.11.7
[2.11.6]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.11.5...v2.11.6
[2.11.5]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.11.4...v2.11.5
[2.11.4]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.11.3...v2.11.4
[2.11.3]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.11.2...v2.11.3
[2.11.2]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.11.1...v2.11.2
[2.11.1]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.11.0...v2.11.1
[2.11.0]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.10.8...v2.11.0
[2.10.8]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.10.7...v2.10.8
[2.10.7]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.10.6...v2.10.7
[2.10.6]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.10.5...v2.10.6
[2.10.5]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.10.4...v2.10.5
[2.10.4]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.10.3...v2.10.4
[2.10.3]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.10.2...v2.10.3
[2.10.2]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.10.1...v2.10.2
[2.10.1]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.10.0...v2.10.1
[2.10.0]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.9.6...v2.10.0
[2.9.6]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.9.5...v2.9.6
[2.9.5]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.9.4...v2.9.5
[2.9.4]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.9.3...v2.9.4
[2.9.3]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.9.2...v2.9.3
[2.9.2]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.9.1...v2.9.2
[2.9.1]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.9.0...v2.9.1
[2.9.0]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.8.2...v2.9.0
[2.8.2]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.8.1...v2.8.2
[2.8.1]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.8.0...v2.8.1
[2.8.0]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.7.2...v2.8.0
[2.7.2]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.7.1...v2.7.2
[2.7.1]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.7.0...v2.7.1
[2.7.0]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.6.2...v2.7.0
[2.6.2]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.6.1...v2.6.2
[2.6.1]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.6.0...v2.6.1
[2.6.0]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.5.0...v2.6.0
[2.5.0]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.4.0...v2.5.0
[2.4.0]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.3.1...v2.4.0
[2.3.1]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.3...v2.3.1
[2.3.0]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.2.0...v2.3
[2.2.0]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.1.2...v2.2.0
[2.1.2]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.1.1...v2.1.2
[2.1.1]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.1.0...v2.1.1
[2.1.0]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.0.0...v2.1.0
[2.0.0]: https://github.com/thomaz-ozi/ozi-ui/releases/tag/v2.0.0
