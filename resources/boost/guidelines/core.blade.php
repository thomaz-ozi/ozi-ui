@verbatim
## ozi-ui (`ozi-ui/core`)

Declarative UI plugins for Blade and Livewire 3/4: select, rich-text/Markdown editor, validation,
autocomplete, search, hierarchical checkboxes, toggle, audio and data loading. Plain JavaScript, no
npm, no build step, no jQuery. Configuration is by `data-ozi-*` attributes.

### Rules

- Use the ozi-ui component instead of writing your own: `ozi-select` (custom select), `ozi-autocomplete`
  (input with suggestions), `ozi-editor` (rich text or Markdown), `ozi-validate`, `ozi-search` (live
  filter), `ozi-check` (switch → group → items checkboxes; it has NO radio buttons), `ozi-toggle`
  (show/hide), `ozi-audio`, `ozi-loaddata` (`data-zld-*`: send fields, put the answer in the page).
- Never invent attribute names. Every attribute is listed in the plugin manifest, e.g.
  `vendor/ozi-ui/core/public/plugins/ozi-ui/components/ozi-select/ozi-select.manifest.json`
  (also `modules/ozi-validate/`, `modules/ozi-loaddata/`, `behaviors/ozi-toggle/`,
  `integrations/adapters/ozi-livewire.manifest.json`). An attribute that is not there does not exist.
- On/off attributes need a value: `data-ozi-required="true"`, not a bare `data-ozi-required`.
- Load only what the page uses, with the keys of the directives (dependencies come along):
  `@oziStyles(['select', 'editor'])` in the `<head>` and `@oziScripts(['select', 'editor', 'livewire'])`.
- Listen to changes with `addEventListener('ozi:change', e => e.detail)`;
  `detail = { component, name, value, source }` (`source` is `'user'` or `'api'`).
- `ozi-copy` and `ozi-paste` were removed in 2.0: write the small Alpine snippet instead
  (`navigator.clipboard.writeText(...)`; to paste, set the value and dispatch `input` + `change`).
- No component authorizes anything: validate and authorize every value again on the server.
- HTML from `data-ozi-editor-html` is sanitized in the browser; sanitize again on the server before
  `{!! !!}`. Markdown (`data-ozi-editor-md`): render with
  `Str::markdown($text, ['html_input' => 'strip', 'allow_unsafe_links' => false])`.

### Livewire

Add `'livewire'` to `@oziScripts` and wrap the component in `wire:ignore`. Preferred binding:
`data-ozi-livewire-native="#input-id"` pointing to a hidden `<input wire:model...>`, so `.live`,
`.debounce` and `.lazy` apply. `data-ozi-livewire-model="property"` (sets the property directly) also
works. Multiple selects bind to an `array` property. Dependent selects (State → City): put the
child's `wire:ignore` inside a `wire:key` that includes the parent value and clear the child in
`updated...()`; do not use `data-ozi-livewire-options-event` for that.

<code-snippet name="ozi-select bound to a Livewire property" lang="blade">
@oziScripts(['select', 'livewire'])

<input id="state-input" type="hidden" wire:model.live="state">
<div wire:ignore>
    <div data-ozi-select="state"
         data-ozi-livewire-native="#state-input"
         data-ozi-select-value-placeholder="Pick a state"
         data-ozi-select-required="true"></div>
    <script type="application/json" data-ozi-select-options="state">@json($states)</script>
</div>
</code-snippet>

### Check your work

- `php artisan ozi:check --lint` checks every `data-ozi-*` attribute in the Blade views against the
  manifests (`OZI-W001`, with the correct name for a typo) and that each plugin used is loaded by an
  `@oziScripts` (`OZI-W003`), and flags an empty `data-ozi-required` (`OZI-W004`: write `="true"` or
  `="false"`, the empty value means opposite things on different plugins). It exits with code 1 on any
  finding: run it after editing views and fix what it reports.
- In the browser (development), the same mistakes log `OZI-W001`/`OZI-W002` in the console with the
  suggested name: use the suggestion.
- In the browser, `await OZI.inspect()` lists every component on the page (plugin, key, mounted,
  problems) and `await OZI.inspect(el)` returns one as JSON: each attribute with its effective value and
  where it came from (`attribute`, `i18n`, `default`, `pluginConf`), the problems on that element (wrong
  name, empty boolean that switches the option off, plugin not loaded, duplicate key, CSS missing) and its
  state. Use it to confirm a change did what you meant, instead of guessing from the markup.
- After `composer update ozi-ui/core`, run `php artisan ozi:upgrade`: it updates the published copy in
  `public/plugins/ozi-ui` (if there is one), lists what changed with security fixes first, and runs
  the lint.

Docs: https://oziui.com/en/docs/introduction · every page as Markdown with `.md` · full text for
assistants: https://oziui.com/llms-full.txt
@endverbatim
