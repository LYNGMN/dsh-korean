// @dsh-korean/render-markdown 통합 화면 번들 진입점.
import React, { useSyncExternalStore } from 'react'
import { createOptionsStore, browserStorage, mountToggleFeature, mountScrollNavFeature } from './options.js'
import { MarkdownOptionsCard, OPTIONS_NS, en as optEn, ko as optKo, zh as optZh } from './options-ui.jsx'
import OPTIONS_STYLE from './options-style.css'
import * as footnote from './footnote.js'
import * as pathLinks from './path-links.js'
import * as docExport from './doc-export.js'
import * as scrollNav from './scroll-nav.js'
import * as fileActions from './file-actions.jsx'
import * as readingView from './reading-view.jsx'
import { createPaletteStore } from './mermaid/palette-store.js'
import { createRenderer } from './mermaid/render.js'
import { createFenceLayer } from './mermaid/ui.jsx'
import { NS as MERMAID_NS, en as mmdEn, ko as mmdKo } from './mermaid/labels.js'
import MERMAID_STYLE from './mermaid/style.css'
import { createMarkdownFenceLayer, MARKDOWN_CARD_NS, MARKDOWN_LANGS, en as mdCardEn, ko as mdCardKo } from './markdown-card/ui.jsx'
import MARKDOWN_CARD_STYLE from './markdown-card/style.css'

export const PACKAGE_ID = '@dsh-korean/render-markdown'
export const FENCE_SLOT = 'conversation.chat.markdown.fence'
export const FENCE_LAYER_ID = '@dsh-korean/render-markdown/fence'
export const MARKDOWN_FENCE_LAYER_ID = '@dsh-korean/render-markdown/markdown-fence'
export const LANGS = ['mermaid', 'mmd']
export { MARKDOWN_LANGS }

function appendStyle(doc, pluginTag, css) {
  if (!doc?.head) return () => {}
  const tag = doc.createElement('style')
  tag.dataset.plugin = pluginTag
  tag.textContent = css
  doc.head.appendChild(tag)
  return () => tag.remove()
}

function registerDict(ctx, locale, ns, dict, label) {
  if (locale && typeof locale.register === 'function') {
    ctx.effect(() => locale.register(ns, dict), label)
    return {
      t: typeof locale.bind === 'function' ? locale.bind(ns) : undefined,
      subscribe: typeof locale.subscribe === 'function' ? (fn) => locale.subscribe(fn) : undefined,
    }
  }
  return {}
}

/**
 * @param {(spec: string) => any} require - DSH module loader require (including require.async)
 */
export function createPlugin(require) {
  const loadMermaid = () => require.async('./client.mermaid.js')
  return {
    inject: ['slots', 'locale'],
    apply(ctx) {
      if (typeof window === 'undefined' || !window.document) return
      const doc = window.document
      const locale = ctx.locale
      const hasLocale = !!(locale && typeof locale.register === 'function')

      const optionsStore = createOptionsStore(browserStorage(window), window)
      ctx.effect(() => () => optionsStore.dispose(), 'dsh-markdown: options store')

      // Register dictionaries for options card and each feature.
      registerDict(ctx, locale, OPTIONS_NS, { ko: optKo, en: optEn, zh: optZh }, 'dsh-markdown: options dictionaries')
      const footnoteI18n = registerDict(ctx, locale, footnote.NS, footnote.dictionaries, 'dsh-markdown: footnote dictionaries')
      const pathI18n = registerDict(ctx, locale, pathLinks.NS, pathLinks.dictionaries, 'dsh-markdown: path-links dictionaries')
      const docExportI18n = registerDict(ctx, locale, docExport.NS, docExport.dictionaries, 'dsh-markdown: doc-export dictionaries')
      const scrollNavI18n = registerDict(ctx, locale, scrollNav.NS, scrollNav.dictionaries, 'dsh-markdown: scroll-nav dictionaries')
      if (hasLocale) ctx.effect(() => locale.register(MERMAID_NS, { ko: mmdKo, en: mmdEn }), 'dsh-markdown: mermaid dictionaries')
      if (hasLocale) ctx.effect(() => locale.register(MARKDOWN_CARD_NS, { ko: mdCardKo, en: mdCardEn }), 'dsh-markdown: markdown-card dictionaries')

      // Options panel on the bundle's Plugins page.
      ctx.effect(() => appendStyle(doc, 'dsh-markdown-options', OPTIONS_STYLE), 'dsh-markdown: options styles')
      ctx.slots.inject('plugins.bundle.config', () => ctx.slots.register({
        name: 'plugins.bundle.config',
        key: PACKAGE_ID,
        ...(hasLocale ? { locale: OPTIONS_NS } : {}),
        inject: () => ({ store: optionsStore }),
      }, MarkdownOptionsCard))

      // 1. Footnote preview (chat answers + markdown preview).
      ctx.effect(
        () => mountToggleFeature(optionsStore, 'footnote', () => footnote.install(window, footnoteI18n)),
        'dsh-markdown: footnote preview',
      )

      // 2. Mermaid diagrams (chat answer code fences).
      ctx.effect(
        () => mountToggleFeature(optionsStore, 'mermaid', () => appendStyle(doc, 'dsh-markdown-mermaid', MERMAID_STYLE)),
        'dsh-markdown: mermaid styles',
      )
      const renderer = createRenderer(loadMermaid)
      const paletteStore = createPaletteStore(window)
      const MermaidLayer = createFenceLayer({ renderer, paletteStore })
      function FenceSwitch(props) {
        const enabled = useSyncExternalStore(optionsStore.subscribe, () => optionsStore.isEnabled('mermaid'))
        if (!enabled) return props.children ?? null
        return <MermaidLayer {...props} />
      }
      for (const key of LANGS) {
        ctx.slots.inject(FENCE_SLOT, () => ctx.slots.register({
          name: FENCE_SLOT,
          key,
          id: FENCE_LAYER_ID,
          ...(hasLocale ? { locale: MERMAID_NS } : {}),
        }, FenceSwitch))
      }

      // 3. Path links in the markdown preview (waits for sidebarRight / sessions / remote).
      if (typeof ctx.inject === 'function') {
        ctx.inject(pathLinks.SERVICES, (scope) => {
          scope.effect(
            () => mountToggleFeature(optionsStore, 'pathLinks', () => pathLinks.install(window, pathLinks.depsFrom(scope, pathI18n))),
            'dsh-markdown: path links',
          )
        })
      }

      // 4. Markdown code block preview cards (markdown / md fences in chat answers).
      ctx.effect(
        () => mountToggleFeature(optionsStore, 'markdownCard', () => appendStyle(doc, 'dsh-markdown-card', MARKDOWN_CARD_STYLE)),
        'dsh-markdown: markdown-card styles',
      )
      const MarkdownLayer = createMarkdownFenceLayer()
      function MarkdownFenceSwitch(props) {
        const enabled = useSyncExternalStore(optionsStore.subscribe, () => optionsStore.isEnabled('markdownCard'))
        if (!enabled) return props.children ?? null
        return <MarkdownLayer {...props} />
      }
      for (const key of MARKDOWN_LANGS) {
        ctx.slots.inject(FENCE_SLOT, () => ctx.slots.register({
          name: FENCE_SLOT,
          key,
          id: MARKDOWN_FENCE_LAYER_ID,
          ...(hasLocale ? { locale: MARKDOWN_CARD_NS } : {}),
        }, MarkdownFenceSwitch))
      }

      // 5. Document / plan markdown preview copy-all & download toolbar.
      ctx.effect(() => docExport.install(window, docExportI18n), 'dsh-markdown: doc export toolbar')

      // 6. Reading-view (eye) · copy-all · download buttons in the file preview header (text, markdown, code, CSV/TSV, HTML).
      const fileReader = { read: null }
      if (typeof ctx.inject === 'function') {
        ctx.inject(fileActions.SERVICES, (scope) => {
          scope.effect(() => {
            fileReader.read = (sessionId, path, signal) => scope.remote.workspaceFiles.readBytes(sessionId, path, {}, signal)
            return () => { fileReader.read = null }
          }, 'dsh-markdown: file reader')
        })
      }
      const fileActionsI18n = registerDict(ctx, locale, fileActions.NS, fileActions.dictionaries, 'dsh-markdown: file-actions dictionaries')
      ctx.effect(() => appendStyle(doc, 'dsh-markdown-file-actions', fileActions.CSS), 'dsh-markdown: file-actions styles')
      ctx.effect(
        () => appendStyle(doc, 'dsh-markdown-reading-view', `${MARKDOWN_CARD_STYLE}\n${readingView.CSS}`),
        'dsh-markdown: reading-view styles',
      )
      const readingModes = readingView.createModeStore()
      for (const [viewer, key] of Object.entries(fileActions.VIEWERS)) {
        const FileActions = fileActions.createFileActions({ getRead: () => fileReader.read, win: window, viewer, modes: readingModes })
        ctx.slots.inject(fileActions.ACTION_SLOT, () => ctx.slots.register({
          name: fileActions.ACTION_SLOT,
          key,
          ...(fileActionsI18n.t ? { locale: fileActions.NS } : {}),
        }, FileActions))
      }

      // 7. Floating scroll-to-top / scroll-to-bottom buttons for /plan, markdown & text/code file previews.
      ctx.effect(
        () => mountScrollNavFeature(optionsStore, (mode) => scrollNav.install(window, scrollNavI18n, mode)),
        'dsh-markdown: scroll nav',
      )
    },
    internals: {
      createOptionsStore,
      mountToggleFeature,
      mountScrollNavFeature,
      MarkdownOptionsCard,
      footnote,
      pathLinks,
      docExport,
      scrollNav,
      fileActions,
      readingView,
      mermaid: { createRenderer, createPaletteStore, createFenceLayer },
      markdownCard: { createMarkdownFenceLayer },
    },
  }
}
