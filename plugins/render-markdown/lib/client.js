// DSH Markdown 화면 번들 1.1.0. scripts/build.mjs가 src/로 만든다. 직접 고치지 않는다.
window.__ModuleLoader__.load({
  id: '@dsh-korean/render-markdown',
  factory(require) {
    const module = { exports: {} }
    const exports = module.exports
    ;(function (module, exports, require) {
      var __create = Object.create;
      var __defProp = Object.defineProperty;
      var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
      var __getOwnPropNames = Object.getOwnPropertyNames;
      var __getProtoOf = Object.getPrototypeOf;
      var __hasOwnProp = Object.prototype.hasOwnProperty;
      var __export = (target, all) => {
        for (var name in all)
          __defProp(target, name, { get: all[name], enumerable: true });
      };
      var __copyProps = (to, from, except, desc) => {
        if (from && typeof from === "object" || typeof from === "function") {
          for (let key of __getOwnPropNames(from))
            if (!__hasOwnProp.call(to, key) && key !== except)
              __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
        }
        return to;
      };
      var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
        // If the importer is in node compatibility mode or this is not an ESM
        // file that has been converted to a CommonJS file using a Babel-
        // compatible transform (i.e. "__esModule" has not been set), then set
        // "default" to the CommonJS "module.exports" for node compatibility.
        isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
        mod
      ));
      var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
      
      // src/plugin.jsx
      var plugin_exports = {};
      __export(plugin_exports, {
        FENCE_LAYER_ID: () => FENCE_LAYER_ID,
        FENCE_SLOT: () => FENCE_SLOT,
        LANGS: () => LANGS,
        MARKDOWN_FENCE_LAYER_ID: () => MARKDOWN_FENCE_LAYER_ID,
        MARKDOWN_LANGS: () => MARKDOWN_LANGS,
        PACKAGE_ID: () => PACKAGE_ID,
        createPlugin: () => createPlugin
      });
      module.exports = __toCommonJS(plugin_exports);
      var import_react8 = __toESM(require("react"), 1);
      
      // src/options.js
      var STORAGE_KEY = "dsh-markdown:options";
      var OPTIONS_CHANGED_EVENT = "dsh-markdown:options-changed";
      var FEATURES = Object.freeze(["footnote", "mermaid", "pathLinks", "markdownCard"]);
      var SCROLL_KEY = "scrollNav";
      var SCROLL_MODES = Object.freeze(["off", "auto", "always"]);
      var DEFAULT_OPTIONS = Object.freeze({
        footnote: true,
        mermaid: true,
        pathLinks: true,
        markdownCard: true,
        scrollNav: "auto"
      });
      function normalizeScrollMode(value) {
        if (value === "off" || value === "auto" || value === "always") return value;
        if (value === false) return "off";
        return DEFAULT_OPTIONS.scrollNav;
      }
      function normalizeOptions(raw) {
        let source = raw;
        if (typeof source === "string") {
          try {
            source = JSON.parse(source);
          } catch {
            source = null;
          }
        }
        const obj = source && typeof source === "object" && !Array.isArray(source) ? source : {};
        const next = {};
        for (const key of FEATURES) {
          next[key] = typeof obj[key] === "boolean" ? obj[key] : DEFAULT_OPTIONS[key];
        }
        next[SCROLL_KEY] = normalizeScrollMode(obj[SCROLL_KEY]);
        return Object.freeze(next);
      }
      function sameOptions(a, b) {
        return FEATURES.every((key) => a[key] === b[key]) && a[SCROLL_KEY] === b[SCROLL_KEY];
      }
      function browserStorage(win = typeof window !== "undefined" ? window : void 0) {
        try {
          return win?.localStorage ?? null;
        } catch {
          return null;
        }
      }
      function createOptionsStore(storage = browserStorage(), win = typeof window !== "undefined" ? window : void 0) {
        const read = () => {
          try {
            return normalizeOptions(storage?.getItem?.(STORAGE_KEY) ?? null);
          } catch {
            return DEFAULT_OPTIONS;
          }
        };
        let current = read();
        const listeners = /* @__PURE__ */ new Set();
        const publish = (next) => {
          if (sameOptions(current, next)) return;
          current = next;
          for (const listener of listeners) listener();
        };
        const onStorage = (event) => {
          if (!event || event.key === null || event.key === STORAGE_KEY) publish(read());
        };
        if (typeof win?.addEventListener === "function") {
          win.addEventListener("storage", onStorage);
        }
        return {
          get: () => current,
          isEnabled: (key) => key === SCROLL_KEY ? current[SCROLL_KEY] !== "off" : current[key] !== false,
          getScrollMode: () => current[SCROLL_KEY],
          set(key, value) {
            if (!FEATURES.includes(key) && key !== SCROLL_KEY) return current;
            const normalized = key === SCROLL_KEY ? normalizeScrollMode(value) : Boolean(value);
            const next = normalizeOptions({ ...current, [key]: normalized });
            try {
              storage?.setItem?.(STORAGE_KEY, JSON.stringify(next));
            } catch {
            }
            publish(next);
            if (typeof win?.dispatchEvent === "function" && typeof win?.CustomEvent === "function") {
              try {
                win.dispatchEvent(new win.CustomEvent(OPTIONS_CHANGED_EVENT, { detail: next }));
              } catch {
              }
            }
            return next;
          },
          toggle(key) {
            if (key === SCROLL_KEY) {
              return this.set(SCROLL_KEY, current[SCROLL_KEY] === "off" ? "auto" : "off");
            }
            return this.set(key, !this.isEnabled(key));
          },
          refresh: () => publish(read()),
          subscribe(listener) {
            listeners.add(listener);
            return () => listeners.delete(listener);
          },
          dispose() {
            if (typeof win?.removeEventListener === "function") {
              win.removeEventListener("storage", onStorage);
            }
            listeners.clear();
          }
        };
      }
      function mountToggleFeature(store, key, start) {
        let dispose = null;
        const sync = () => {
          const on = store.isEnabled(key);
          if (on && !dispose) {
            dispose = start() || null;
          } else if (!on && dispose) {
            try {
              dispose();
            } finally {
              dispose = null;
            }
          }
        };
        const off = store.subscribe(sync);
        sync();
        return () => {
          off();
          if (dispose) {
            try {
              dispose();
            } finally {
              dispose = null;
            }
          }
        };
      }
      function mountScrollNavFeature(store, start) {
        let instance = null;
        const teardown = () => {
          if (!instance) return;
          try {
            if (typeof instance === "function") instance();
            else instance.dispose?.();
          } finally {
            instance = null;
          }
        };
        const sync = () => {
          const mode = store.getScrollMode();
          if (mode === "off") {
            teardown();
            return;
          }
          if (!instance) {
            instance = start(mode) || null;
          } else if (typeof instance.setMode === "function") {
            instance.setMode(mode);
          } else {
            teardown();
            instance = start(mode) || null;
          }
        };
        const off = store.subscribe(sync);
        sync();
        return () => {
          off();
          teardown();
        };
      }
      
      // src/options-ui.jsx
      var import_react = __toESM(require("react"), 1);
      var OPTIONS_NS = "dsh-markdown-options";
      var ko = {
        summary: "각주 미리 보기, 다이어그램, 경로 바로가기, 마크다운 코드 블록 미리 보기, 문서 스크롤 버튼을 따로 설정해요.",
        heading: "기능 켜고 끄기",
        hint: "바꾸면 다시 켜지 않아도 열려 있는 대화와 미리 보기에 바로 적용돼요.",
        "feature.footnote.title": "각주 미리 보기",
        "feature.footnote.desc": "채팅 답과 마크다운 미리 보기에서 각주 번호에 마우스를 올리면 내용을 미리 보고, 누르면 본문·각주 사이를 오가요.",
        "feature.mermaid.title": "다이어그램",
        "feature.mermaid.desc": "채팅 답의 Mermaid 코드 블록을 DSH 테마 색 그림 카드로 보여 주고, 전체 화면·원문 보기·SVG/PNG 저장을 지원해요.",
        "feature.pathLinks.title": "경로 바로가기",
        "feature.pathLinks.desc": "마크다운 미리 보기에서 코드로 적힌 절대 경로를 누르면 새 탭으로 열고, 옆 ↗로 Finder에서 보여 줘요.",
        "feature.markdownCard.title": "마크다운 코드 블록 미리 보기",
        "feature.markdownCard.desc": "채팅 답의 markdown·md 코드 블록을 서식이 적용된 카드로 보여 주고, 원문 전환·복사·.md 파일 저장을 지원해요.",
        "feature.scrollNav.title": "문서 스크롤 버튼",
        "feature.scrollNav.desc": "계획(/plan) 미리 보기·계획 탭·마크다운 문서·텍스트와 코드 파일을 읽을 때 맨 위로/맨 아래로 이동 버튼을 띄워요.",
        "feature.scrollNav.mode.off": "끄기",
        "feature.scrollNav.mode.auto": "스크롤 시",
        "feature.scrollNav.mode.always": "항상",
        "feature.scrollNav.state.off": "문서 스크롤 버튼을 껐어요.",
        "feature.scrollNav.state.auto": "문서 스크롤 버튼을 스크롤 시 표시로 바꿨어요.",
        "feature.scrollNav.state.always": "문서 스크롤 버튼을 항상 표시로 바꿨어요.",
        "state.on": "{name} 기능을 켰어요.",
        "state.off": "{name} 기능을 껐어요."
      };
      var en = {
        summary: "Configure footnote preview, diagrams, path links, markdown code block preview, and document scroll buttons.",
        heading: "Features",
        hint: "Changes apply immediately to open chats and markdown previews without restarting.",
        "feature.footnote.title": "Footnote Preview",
        "feature.footnote.desc": "Previews footnotes on hover in chat answers and the markdown preview, and jumps between the text and each note.",
        "feature.mermaid.title": "Diagrams",
        "feature.mermaid.desc": "Draws Mermaid code blocks in chat answers as DSH-themed diagrams with full-screen zoom, source toggle, and SVG/PNG export.",
        "feature.pathLinks.title": "Path Links",
        "feature.pathLinks.desc": "Click an absolute path written as inline code in the markdown preview to open the file, or click ↗ to reveal it in Finder.",
        "feature.markdownCard.title": "Markdown Code Block Preview",
        "feature.markdownCard.desc": "Renders markdown and md code blocks in chat answers with formatting applied, plus source toggle, copy, and .md download.",
        "feature.scrollNav.title": "Document Scroll Buttons",
        "feature.scrollNav.desc": "Shows floating scroll-to-top and scroll-to-bottom buttons when reading /plan views, markdown documents, and text or code files.",
        "feature.scrollNav.mode.off": "Off",
        "feature.scrollNav.mode.auto": "On scroll",
        "feature.scrollNav.mode.always": "Always",
        "feature.scrollNav.state.off": "Turned off document scroll buttons.",
        "feature.scrollNav.state.auto": "Set document scroll buttons to show on scroll.",
        "feature.scrollNav.state.always": "Set document scroll buttons to always show.",
        "state.on": "Turned on {name}.",
        "state.off": "Turned off {name}."
      };
      var zh = {
        summary: "分别设置脚注预览、图表、路径快捷链接、Markdown 代码块预览以及文档滚动按钮。",
        heading: "功能开关",
        hint: "更改后会立即应用于已打开的对话和预览，无需重启。",
        "feature.footnote.title": "脚注预览",
        "feature.footnote.desc": "在对话回复和 Markdown 预览中悬停脚注编号时预览内容，点击可在正文与脚注间跳转。",
        "feature.mermaid.title": "图表",
        "feature.mermaid.desc": "将对话回复中的 Mermaid 代码块渲染为适配 DSH 主题的图表卡片，支持全屏、查看源码及导出 SVG/PNG。",
        "feature.pathLinks.title": "路径链接",
        "feature.pathLinks.desc": "在 Markdown 预览中点击行内代码里的绝对路径即可打开文件，点击旁边的 ↗ 可在访达中显示。",
        "feature.markdownCard.title": "Markdown 代码块预览",
        "feature.markdownCard.desc": "将对话回复中的 markdown/md 代码块显示为排版卡片，支持切换源码、复制和保存为 .md 文件。",
        "feature.scrollNav.title": "文档滚动按钮",
        "feature.scrollNav.desc": "在阅读 /plan 视图、计划标签页、Markdown 文档和文本/代码文件时显示置顶和置底按钮。",
        "feature.scrollNav.mode.off": "关闭",
        "feature.scrollNav.mode.auto": "滚动时",
        "feature.scrollNav.mode.always": "始终",
        "feature.scrollNav.state.off": "已关闭文档滚动按钮。",
        "feature.scrollNav.state.auto": "已将文档滚动按钮设为滚动时显示。",
        "feature.scrollNav.state.always": "已将文档滚动按钮设为始终显示。",
        "state.on": "已开启{name}。",
        "state.off": "已关闭{name}。"
      };
      var ja = {
        summary: "脚注プレビュー、ダイアグラム、パスリンク、Markdown コードブロックプレビュー、スクロールボタンを個別に設定します。",
        heading: "機能設定",
        hint: "変更は再起動なしで開いている会話とプレビューにすぐ反映されます。",
        "feature.footnote.title": "脚注プレビュー",
        "feature.footnote.desc": "チャット回答や Markdown プレビューで脚注番号にカーソルを合わせると内容をプレビューし、クリックで本文と脚注を移動できます。",
        "feature.mermaid.title": "ダイアグラム",
        "feature.mermaid.desc": "チャット回答内の Mermaid コードブロックを DSH テーマに合わせた図カードで表示し、全画面・ソース切替・SVG/PNG 保存に対応します。",
        "feature.pathLinks.title": "パスリンク",
        "feature.pathLinks.desc": "Markdown プレビュー内のインラインコードに書かれた絶対パスをクリックしてファイルを開き、隣の ↗ で Finder に表示します。",
        "feature.markdownCard.title": "Markdown コードブロックプレビュー",
        "feature.markdownCard.desc": "チャット回答の markdown / md コードブロックを整形カードとして表示し、ソース切替・コピー・.md 保存に対応します。",
        "feature.scrollNav.title": "スクロールボタン",
        "feature.scrollNav.desc": "/plan プレビュー、Markdown ドキュメント、テキストやコードの閲覧時に一番上・一番下への移動ボタンを表示します。",
        "feature.scrollNav.mode.off": "オフ",
        "feature.scrollNav.mode.auto": "スクロール時",
        "feature.scrollNav.mode.always": "常に表示",
        "feature.scrollNav.state.off": "スクロールボタンをオフにしました。",
        "feature.scrollNav.state.auto": "スクロールボタンをスクロール時のみ表示に設定しました。",
        "feature.scrollNav.state.always": "スクロールボタンを常に表示に設定しました。",
        "state.on": "{name}をオンにしました。",
        "state.off": "{name}をオフにしました。"
      };
      var es = {
        summary: "Configura por separado la vista previa de notas, diagramas, enlaces de ruta, tarjetas Markdown y botones de desplazamiento.",
        heading: "Funciones",
        hint: "Los cambios se aplican al instante en los chats y vistas previas abiertas sin reiniciar.",
        "feature.footnote.title": "Vista previa de notas",
        "feature.footnote.desc": "Muestra el contenido de las notas al pasar el cursor y permite saltar entre el texto y cada nota al hacer clic.",
        "feature.mermaid.title": "Diagramas",
        "feature.mermaid.desc": "Dibuja bloques Mermaid en las respuestas con los colores del tema de DSH, pantalla completa, código fuente y exportación SVG/PNG.",
        "feature.pathLinks.title": "Enlaces de ruta",
        "feature.pathLinks.desc": "Haz clic en rutas absolutas en código en línea dentro de la vista Markdown para abrir el archivo, o en ↗ para mostrarlo en Finder.",
        "feature.markdownCard.title": "Vista previa de bloques Markdown",
        "feature.markdownCard.desc": "Muestra bloques markdown y md en el chat con formato aplicado, cambio a código fuente, copia y guardado en .md.",
        "feature.scrollNav.title": "Botones de desplazamiento",
        "feature.scrollNav.desc": "Muestra botones flotantes para ir arriba o abajo al leer vistas /plan, documentos Markdown y archivos de texto o código.",
        "feature.scrollNav.mode.off": "Desactivado",
        "feature.scrollNav.mode.auto": "Al desplazar",
        "feature.scrollNav.mode.always": "Siempre",
        "feature.scrollNav.state.off": "Se desactivaron los botones de desplazamiento.",
        "feature.scrollNav.state.auto": "Los botones de desplazamiento se mostrarán al desplazar.",
        "feature.scrollNav.state.always": "Los botones de desplazamiento se mostrarán siempre.",
        "state.on": "Se activó {name}.",
        "state.off": "Se desactivó {name}."
      };
      var fr = {
        summary: "Configurez séparément l’aperçu des notes, les diagrammes, les liens de chemin, l’aperçu Markdown et les boutons de défilement.",
        heading: "Fonctionnalités",
        hint: "Les modifications s’appliquent immédiatement aux discussions et aperçus ouverts sans redémarrer.",
        "feature.footnote.title": "Aperçu des notes de bas de page",
        "feature.footnote.desc": "Affiche l’aperçu des notes au survol dans les réponses et l’aperçu Markdown, et navigue entre texte et note au clic.",
        "feature.mermaid.title": "Diagrammes",
        "feature.mermaid.desc": "Affiche les blocs Mermaid aux couleurs du thème DSH avec mode plein écran, code source et export SVG/PNG.",
        "feature.pathLinks.title": "Liens de chemin",
        "feature.pathLinks.desc": "Cliquez sur un chemin absolu en code en ligne dans l’aperçu Markdown pour ouvrir le fichier, ou sur ↗ pour le montrer dans le Finder.",
        "feature.markdownCard.title": "Aperçu des blocs Markdown",
        "feature.markdownCard.desc": "Affiche les blocs markdown et md mis en forme dans le chat, avec bascule source, copie et enregistrement .md.",
        "feature.scrollNav.title": "Boutons de défilement",
        "feature.scrollNav.desc": "Affiche des boutons flottants haut/bas lors de la lecture des vues /plan, documents Markdown et fichiers texte ou code.",
        "feature.scrollNav.mode.off": "Désactivé",
        "feature.scrollNav.mode.auto": "Au défilement",
        "feature.scrollNav.mode.always": "Toujours",
        "feature.scrollNav.state.off": "Boutons de défilement désactivés.",
        "feature.scrollNav.state.auto": "Boutons de défilement affichés lors du défilement.",
        "feature.scrollNav.state.always": "Boutons de défilement toujours affichés.",
        "state.on": "{name} activé.",
        "state.off": "{name} désactivé."
      };
      var de = {
        summary: "Konfigurieren Sie Fußnotenvorschau, Diagramme, Pfadlinks, Markdown-Codeblock-Vorschau und Scroll-Schaltflächen einzeln.",
        heading: "Funktionen",
        hint: "Änderungen gelten ohne Neustart sofort für geöffnete Chats und Vorschauen.",
        "feature.footnote.title": "Fußnotenvorschau",
        "feature.footnote.desc": "Zeigt Fußnoten in Antworten und Markdown-Vorschauen beim Überfahren an und springt per Klick zwischen Text und Fußnote.",
        "feature.mermaid.title": "Diagramme",
        "feature.mermaid.desc": "Rendert Mermaid-Codeblöcke im DSH-Design mit Vollbildansicht, Quelltextumschaltung und SVG/PNG-Export.",
        "feature.pathLinks.title": "Pfadlinks",
        "feature.pathLinks.desc": "Klicken Sie in der Markdown-Vorschau auf einen absoluten Inline-Code-Pfad zum Öffnen oder auf ↗, um ihn im Finder zu zeigen.",
        "feature.markdownCard.title": "Markdown-Codeblock-Vorschau",
        "feature.markdownCard.desc": "Zeigt markdown- und md-Codeblöcke in Chat-Antworten formatiert an, mit Quelltextansicht, Kopieren und .md-Speichern.",
        "feature.scrollNav.title": "Scroll-Schaltflächen",
        "feature.scrollNav.desc": "Zeigt schwebende Schaltflächen nach oben/unten beim Lesen von /plan-Ansichten, Markdown-Dokumenten und Text- oder Codedateien.",
        "feature.scrollNav.mode.off": "Aus",
        "feature.scrollNav.mode.auto": "Beim Scrollen",
        "feature.scrollNav.mode.always": "Immer",
        "feature.scrollNav.state.off": "Scroll-Schaltflächen ausgeschaltet.",
        "feature.scrollNav.state.auto": "Scroll-Schaltflächen werden beim Scrollen angezeigt.",
        "feature.scrollNav.state.always": "Scroll-Schaltflächen werden immer angezeigt.",
        "state.on": "{name} aktiviert.",
        "state.off": "{name} deaktiviert."
      };
      var ru = {
        summary: "Настройте по отдельности предпросмотр сносок, диаграммы, ссылки на пути, карточки Markdown и кнопки прокрутки.",
        heading: "Функции",
        hint: "Изменения сразу применяются к открытым чатам и предпросмотрам без перезапуска.",
        "feature.footnote.title": "Предпросмотр сносок",
        "feature.footnote.desc": "Показывает сноски при наведении в ответах и предпросмотре Markdown и переходит между текстом и сноской по клику.",
        "feature.mermaid.title": "Диаграммы",
        "feature.mermaid.desc": "Отрисовывает блоки Mermaid в цветах темы DSH с полноэкранным просмотром, исходником и экспортом в SVG/PNG.",
        "feature.pathLinks.title": "Ссылки на пути",
        "feature.pathLinks.desc": "Нажмите на абсолютный путь в строке кода в предпросмотре Markdown, чтобы открыть файл, или на ↗ для показа в Finder.",
        "feature.markdownCard.title": "Предпросмотр блоков Markdown",
        "feature.markdownCard.desc": "Отображает блоки markdown и md в ответах в форматированном виде с переключением исходника, копированием и сохранением в .md.",
        "feature.scrollNav.title": "Кнопки прокрутки",
        "feature.scrollNav.desc": "Показывает плавающие кнопки вверх/вниз при чтении /plan, документов Markdown и файлов текста или кода.",
        "feature.scrollNav.mode.off": "Выкл",
        "feature.scrollNav.mode.auto": "При прокрутке",
        "feature.scrollNav.mode.always": "Всегда",
        "feature.scrollNav.state.off": "Кнопки прокрутки выключены.",
        "feature.scrollNav.state.auto": "Кнопки прокрутки показываются при прокрутке.",
        "feature.scrollNav.state.always": "Кнопки прокрутки показываются всегда.",
        "state.on": "Включено: {name}.",
        "state.off": "Выключено: {name}."
      };
      var pt = {
        summary: "Configure separadamente a prévia de notas, diagramas, links de caminho, blocos Markdown e botões de rolagem.",
        heading: "Recursos",
        hint: "As alterações são aplicadas imediatamente aos chats e prévias abertos sem reiniciar.",
        "feature.footnote.title": "Prévia de notas de rodapé",
        "feature.footnote.desc": "Mostra notas de rodapé ao passar o cursor nas respostas e na prévia Markdown, e navega entre o texto e a nota ao clicar.",
        "feature.mermaid.title": "Diagramas",
        "feature.mermaid.desc": "Desenha blocos Mermaid nas respostas com as cores do tema DSH, tela cheia, código-fonte e exportação SVG/PNG.",
        "feature.pathLinks.title": "Links de caminho",
        "feature.pathLinks.desc": "Clique em um caminho absoluto em código em linha na prévia Markdown para abrir o arquivo ou em ↗ para mostrar no Finder.",
        "feature.markdownCard.title": "Prévia de blocos Markdown",
        "feature.markdownCard.desc": "Exibe blocos markdown e md no chat com formatação aplicada, alternância para código-fonte, cópia e download .md.",
        "feature.scrollNav.title": "Botões de rolagem",
        "feature.scrollNav.desc": "Exibe botões flutuantes para ir ao topo ou ao fim ao ler /plan, documentos Markdown e arquivos de texto ou código.",
        "feature.scrollNav.mode.off": "Desativado",
        "feature.scrollNav.mode.auto": "Ao rolar",
        "feature.scrollNav.mode.always": "Sempre",
        "feature.scrollNav.state.off": "Botões de rolagem desativados.",
        "feature.scrollNav.state.auto": "Botões de rolagem configurados para aparecer ao rolar.",
        "feature.scrollNav.state.always": "Botões de rolagem configurados para aparecer sempre.",
        "state.on": "{name} ativado.",
        "state.off": "{name} desativado."
      };
      var dictionaries = { ko, en, zh, ja, es, fr, de, ru, pt };
      var fill = (template, params) => String(template).replace(/\{(\w+)\}/g, (m, k) => params && k in params ? String(params[k]) : m);
      function createFallbackT() {
        const lang = typeof document !== "undefined" ? String(document.documentElement?.lang || "ko").trim().toLowerCase().split(/[-_]/)[0] : "ko";
        const dict = dictionaries[lang] ?? en;
        return (key, params) => fill(dict[key] ?? key, params);
      }
      function wrapT(rawT) {
        const fallback = createFallbackT();
        return (key, params) => {
          let value;
          try {
            value = typeof rawT === "function" ? rawT(key, params) : void 0;
          } catch {
            value = void 0;
          }
          if (typeof value !== "string" || value === "" || value === key || value.endsWith(`.${key}`)) return fallback(key, params);
          return value;
        };
      }
      function FeatureIcon({ feature }) {
        if (feature === "footnote") {
          return /* @__PURE__ */ import_react.default.createElement("svg", { width: "36", height: "36", viewBox: "0 0 36 36", fill: "none", "aria-hidden": "true", focusable: "false" }, /* @__PURE__ */ import_react.default.createElement("g", { transform: "translate(18 18) scale(1.2) translate(-12 -12)", stroke: "url(#dsh-md-opt-footnote)", strokeWidth: "1.67", strokeLinecap: "round", strokeLinejoin: "round" }, /* @__PURE__ */ import_react.default.createElement("path", { d: "m4 19 8-8" }), /* @__PURE__ */ import_react.default.createElement("path", { d: "m12 19-8-8" }), /* @__PURE__ */ import_react.default.createElement("path", { d: "M20 12h-4c0-1.5.442-2 1.5-2.5S20 8.334 20 7.002c0-.472-.17-.93-.484-1.29a2.105 2.105 0 0 0-2.617-.436c-.42.239-.738.614-.899 1.06" })), /* @__PURE__ */ import_react.default.createElement("defs", null, /* @__PURE__ */ import_react.default.createElement("linearGradient", { id: "dsh-md-opt-footnote", x1: "6", y1: "2", x2: "18", y2: "22", gradientUnits: "userSpaceOnUse" }, /* @__PURE__ */ import_react.default.createElement("stop", { stopColor: "#3D94EE" }), /* @__PURE__ */ import_react.default.createElement("stop", { offset: "1", stopColor: "#3F77D8" }))));
        }
        if (feature === "mermaid") {
          return /* @__PURE__ */ import_react.default.createElement("svg", { width: "36", height: "36", viewBox: "0 0 36 36", fill: "none", "aria-hidden": "true", focusable: "false" }, /* @__PURE__ */ import_react.default.createElement("g", { transform: "translate(18.31 17.69) scale(1.09) translate(-12 -12)", stroke: "url(#dsh-md-opt-mermaid)", strokeWidth: "1.83", strokeLinecap: "round", strokeLinejoin: "round" }, /* @__PURE__ */ import_react.default.createElement("rect", { width: "8", height: "8", x: "3", y: "3", rx: "2" }), /* @__PURE__ */ import_react.default.createElement("path", { d: "M7 11v4a2 2 0 0 0 2 2h4" }), /* @__PURE__ */ import_react.default.createElement("rect", { width: "8", height: "8", x: "13", y: "13", rx: "2" })), /* @__PURE__ */ import_react.default.createElement("defs", null, /* @__PURE__ */ import_react.default.createElement("linearGradient", { id: "dsh-md-opt-mermaid", x1: "6", y1: "2", x2: "18", y2: "22", gradientUnits: "userSpaceOnUse" }, /* @__PURE__ */ import_react.default.createElement("stop", { stopColor: "#3D94EE" }), /* @__PURE__ */ import_react.default.createElement("stop", { offset: "1", stopColor: "#3F77D8" }))));
        }
        if (feature === "markdownCard") {
          return /* @__PURE__ */ import_react.default.createElement("svg", { width: "36", height: "36", viewBox: "0 0 36 36", fill: "none", "aria-hidden": "true", focusable: "false" }, /* @__PURE__ */ import_react.default.createElement("g", { transform: "translate(18 18) scale(1.0) translate(-12 -12)", stroke: "url(#dsh-md-opt-mdcard)", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round" }, /* @__PURE__ */ import_react.default.createElement("rect", { width: "20", height: "14", x: "2", y: "5", rx: "2" }), /* @__PURE__ */ import_react.default.createElement("path", { d: "M6 15V9l3 3 3-3v6" }), /* @__PURE__ */ import_react.default.createElement("path", { d: "M17 9v6" }), /* @__PURE__ */ import_react.default.createElement("path", { d: "m14.5 12.5 2.5 2.5 2.5-2.5" })), /* @__PURE__ */ import_react.default.createElement("defs", null, /* @__PURE__ */ import_react.default.createElement("linearGradient", { id: "dsh-md-opt-mdcard", x1: "2", y1: "5", x2: "22", y2: "19", gradientUnits: "userSpaceOnUse" }, /* @__PURE__ */ import_react.default.createElement("stop", { stopColor: "#3D94EE" }), /* @__PURE__ */ import_react.default.createElement("stop", { offset: "1", stopColor: "#3F77D8" }))));
        }
        if (feature === "scrollNav") {
          return /* @__PURE__ */ import_react.default.createElement("svg", { width: "36", height: "36", viewBox: "0 0 36 36", fill: "none", "aria-hidden": "true", focusable: "false" }, /* @__PURE__ */ import_react.default.createElement("g", { transform: "translate(18 18) scale(1.0) translate(-12 -12)", stroke: "url(#dsh-md-opt-scrollnav)", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round" }, /* @__PURE__ */ import_react.default.createElement("path", { d: "m7 15 5 5 5-5" }), /* @__PURE__ */ import_react.default.createElement("path", { d: "m7 9 5-5 5 5" })), /* @__PURE__ */ import_react.default.createElement("defs", null, /* @__PURE__ */ import_react.default.createElement("linearGradient", { id: "dsh-md-opt-scrollnav", x1: "7", y1: "4", x2: "17", y2: "20", gradientUnits: "userSpaceOnUse" }, /* @__PURE__ */ import_react.default.createElement("stop", { stopColor: "#3D94EE" }), /* @__PURE__ */ import_react.default.createElement("stop", { offset: "1", stopColor: "#3F77D8" }))));
        }
        return /* @__PURE__ */ import_react.default.createElement("svg", { width: "36", height: "36", viewBox: "0 0 36 36", fill: "none", "aria-hidden": "true", focusable: "false" }, /* @__PURE__ */ import_react.default.createElement("g", { transform: "translate(18 18) scale(0.88) translate(-12 -12)", stroke: "url(#dsh-md-opt-path)", strokeWidth: "2.27", strokeLinecap: "round", strokeLinejoin: "round" }, /* @__PURE__ */ import_react.default.createElement("path", { d: "M21 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h6" }), /* @__PURE__ */ import_react.default.createElement("path", { d: "m21 3-9 9" }), /* @__PURE__ */ import_react.default.createElement("path", { d: "M15 3h6v6" })), /* @__PURE__ */ import_react.default.createElement("defs", null, /* @__PURE__ */ import_react.default.createElement("linearGradient", { id: "dsh-md-opt-path", x1: "3", y1: "3", x2: "21", y2: "21", gradientUnits: "userSpaceOnUse" }, /* @__PURE__ */ import_react.default.createElement("stop", { stopColor: "#3D94EE" }), /* @__PURE__ */ import_react.default.createElement("stop", { offset: "1", stopColor: "#3F77D8" }))));
      }
      var ITEMS = ["footnote", "mermaid", "pathLinks", "markdownCard"];
      function MarkdownOptionsCard(props) {
        const { t: rawT, view, store } = props;
        if (view === "summary") return wrapT(rawT)("summary");
        return /* @__PURE__ */ import_react.default.createElement(MarkdownOptionsPanel, { rawT, store });
      }
      function MarkdownOptionsPanel({ rawT, store }) {
        const t = (0, import_react.useMemo)(() => wrapT(rawT), [rawT]);
        const options = (0, import_react.useSyncExternalStore)(store.subscribe, store.get);
        const [status, setStatus] = (0, import_react.useState)("");
        const headingId = (0, import_react.useId)();
        const onToggle = (key) => {
          const next = store.toggle(key);
          const name = t(`feature.${key}.title`);
          setStatus(t(next[key] ? "state.on" : "state.off", { name }));
        };
        const onSelectScroll = (mode) => {
          const next = store.set(SCROLL_KEY, mode);
          setStatus(t(`feature.scrollNav.state.${next[SCROLL_KEY]}`));
        };
        const onScrollKeyDown = (event, currentIndex) => {
          let nextIndex = -1;
          if (event.key === "ArrowRight") nextIndex = (currentIndex + 1) % SCROLL_MODES.length;
          else if (event.key === "ArrowLeft") nextIndex = (currentIndex - 1 + SCROLL_MODES.length) % SCROLL_MODES.length;
          else if (event.key === "Home") nextIndex = 0;
          else if (event.key === "End") nextIndex = SCROLL_MODES.length - 1;
          if (nextIndex < 0) return;
          event.preventDefault();
          const nextMode = SCROLL_MODES[nextIndex];
          onSelectScroll(nextMode);
          const buttons = event.currentTarget.parentElement?.querySelectorAll?.("[data-scroll-mode]");
          buttons?.[nextIndex]?.focus?.();
        };
        const scrollMode = options[SCROLL_KEY] || "auto";
        const scrollTitleId = `${headingId}-${SCROLL_KEY}-title`;
        const scrollDescId = `${headingId}-${SCROLL_KEY}-desc`;
        return /* @__PURE__ */ import_react.default.createElement("section", { className: "dshmd-card", "aria-labelledby": headingId }, /* @__PURE__ */ import_react.default.createElement("div", { className: "dshmd-head" }, /* @__PURE__ */ import_react.default.createElement("h3", { id: headingId, className: "dshmd-heading" }, t("heading")), /* @__PURE__ */ import_react.default.createElement("p", { className: "dshmd-hint" }, t("hint"))), /* @__PURE__ */ import_react.default.createElement("ul", { className: "dshmd-list" }, ITEMS.map((key) => {
          const titleId = `${headingId}-${key}-title`;
          const descId = `${headingId}-${key}-desc`;
          const checked = options[key] !== false;
          return /* @__PURE__ */ import_react.default.createElement("li", { key, className: "dshmd-row", "data-feature": key }, /* @__PURE__ */ import_react.default.createElement("span", { className: "dshmd-row-icon" }, /* @__PURE__ */ import_react.default.createElement(FeatureIcon, { feature: key })), /* @__PURE__ */ import_react.default.createElement("div", { className: "dshmd-row-body" }, /* @__PURE__ */ import_react.default.createElement("span", { id: titleId, className: "dshmd-row-title" }, t(`feature.${key}.title`)), /* @__PURE__ */ import_react.default.createElement("span", { id: descId, className: "dshmd-row-desc" }, t(`feature.${key}.desc`))), /* @__PURE__ */ import_react.default.createElement(
            "button",
            {
              type: "button",
              role: "switch",
              className: "dshmd-switch",
              "data-feature-switch": key,
              "aria-checked": checked,
              "aria-labelledby": titleId,
              "aria-describedby": descId,
              onClick: () => onToggle(key)
            },
            /* @__PURE__ */ import_react.default.createElement("span", { className: "dshmd-track", "aria-hidden": "true" }, /* @__PURE__ */ import_react.default.createElement("span", { className: "dshmd-knob" }))
          ));
        }), /* @__PURE__ */ import_react.default.createElement("li", { className: "dshmd-row dshmd-row--choice", "data-feature": SCROLL_KEY }, /* @__PURE__ */ import_react.default.createElement("span", { className: "dshmd-row-icon" }, /* @__PURE__ */ import_react.default.createElement(FeatureIcon, { feature: SCROLL_KEY })), /* @__PURE__ */ import_react.default.createElement("div", { className: "dshmd-row-body" }, /* @__PURE__ */ import_react.default.createElement("span", { id: scrollTitleId, className: "dshmd-row-title" }, t("feature.scrollNav.title")), /* @__PURE__ */ import_react.default.createElement("span", { id: scrollDescId, className: "dshmd-row-desc" }, t("feature.scrollNav.desc"))), /* @__PURE__ */ import_react.default.createElement(
          "div",
          {
            className: "dshmd-seg",
            role: "radiogroup",
            "aria-labelledby": scrollTitleId,
            "aria-describedby": scrollDescId
          },
          SCROLL_MODES.map((mode, idx) => {
            const selected = scrollMode === mode;
            return /* @__PURE__ */ import_react.default.createElement(
              "button",
              {
                key: mode,
                type: "button",
                role: "radio",
                className: "dshmd-seg-btn",
                "data-scroll-mode": mode,
                "aria-checked": selected,
                tabIndex: selected ? 0 : -1,
                onClick: () => onSelectScroll(mode),
                onKeyDown: (e) => onScrollKeyDown(e, idx)
              },
              t(`feature.scrollNav.mode.${mode}`)
            );
          })
        ))), /* @__PURE__ */ import_react.default.createElement("div", { className: "dshmd-sr", role: "status", "aria-live": "polite" }, status));
      }
      
      // src/options-style.css
      var options_style_default = '/* 플러그인 상세 페이지의 기능 켜기/끄기 카드 */\n.dshmd-card {\n  --dshmd-fg: var(--dsw-alias-label-primary, #1f2329);\n  --dshmd-muted: var(--dsw-alias-label-secondary, #5a6270);\n  --dshmd-faint: var(--dsw-alias-label-tertiary, #7a818c);\n  --dshmd-border: var(--dsw-alias-border-l2, rgba(15, 23, 42, .12));\n  --dshmd-surface: var(--dsw-alias-bg-layer-2, rgba(15, 23, 42, .03));\n  --dshmd-hover: var(--dsw-alias-interactive-bg-hover, rgba(38, 49, 72, .06));\n  --dshmd-accent: var(--dsw-alias-state-business-primary, #3d7be0);\n  --dshmd-track-off: var(--dsw-alias-border-l1, rgba(15, 23, 42, .28));\n  --dshmd-ring: var(--dsw-focus-ring-color, var(--dshmd-accent));\n  display: grid;\n  gap: 12px;\n  color: var(--dshmd-fg);\n  font-family: var(--dsw-font-family, system-ui, -apple-system, sans-serif);\n  word-break: keep-all;\n  overflow-wrap: anywhere;\n}\n\nbody[data-ds-dark-theme] .dshmd-card {\n  --dshmd-fg: var(--dsw-alias-label-primary, #f1f3f5);\n  --dshmd-muted: var(--dsw-alias-label-secondary, #a6adb7);\n  --dshmd-faint: var(--dsw-alias-label-tertiary, #8b929c);\n  --dshmd-border: var(--dsw-alias-border-l2, rgba(255, 255, 255, .12));\n  --dshmd-surface: var(--dsw-alias-bg-layer-2, rgba(255, 255, 255, .04));\n  --dshmd-hover: var(--dsw-alias-interactive-bg-hover, rgba(255, 255, 255, .08));\n  --dshmd-accent: var(--dsw-alias-state-business-primary, #4f8ef7);\n  --dshmd-track-off: var(--dsw-alias-border-l1, rgba(255, 255, 255, .28));\n}\n\n.dshmd-card *, .dshmd-card *::before, .dshmd-card *::after {\n  box-sizing: border-box;\n}\n\n.dshmd-head {\n  display: grid;\n  gap: 4px;\n}\n\n.dshmd-heading {\n  margin: 0;\n  font-size: 15px;\n  font-weight: 600;\n  line-height: 22px;\n  color: var(--dshmd-fg);\n}\n\n.dshmd-hint {\n  margin: 0;\n  font-size: 13px;\n  line-height: 1.55;\n  color: var(--dshmd-muted);\n}\n\n.dshmd-list {\n  display: grid;\n  margin: 0;\n  padding: 0;\n  list-style: none;\n  border: 1px solid var(--dshmd-border);\n  border-radius: var(--dsw-radius-lg, 12px);\n  background: var(--dshmd-surface);\n  overflow: hidden;\n}\n\n.dshmd-row {\n  display: flex;\n  align-items: center;\n  gap: 12px;\n  min-height: 64px;\n  padding: 12px 14px;\n}\n\n.dshmd-row + .dshmd-row {\n  border-top: 1px solid var(--dshmd-border);\n}\n\n.dshmd-row-icon {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  flex: none;\n  width: 36px;\n  height: 36px;\n  border-radius: 9px;\n  background: var(--dshmd-hover);\n}\n\n.dshmd-row-icon svg {\n  display: block;\n  width: 24px;\n  height: 24px;\n}\n\n.dshmd-row-body {\n  display: grid;\n  gap: 2px;\n  flex: 1 1 auto;\n  min-width: 0;\n}\n\n.dshmd-row-title {\n  margin: 0;\n  font-size: 14px;\n  font-weight: 600;\n  line-height: 20px;\n  color: var(--dshmd-fg);\n}\n\n.dshmd-row-desc {\n  margin: 0;\n  font-size: 12.5px;\n  line-height: 1.5;\n  color: var(--dshmd-muted);\n}\n\n.dshmd-switch {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  flex: none;\n  min-width: 44px;\n  min-height: 44px;\n  padding: 0 2px;\n  margin: -4px -2px -4px 0;\n  border: 0;\n  border-radius: 10px;\n  background: transparent;\n  cursor: pointer;\n  -webkit-tap-highlight-color: transparent;\n}\n\n.dshmd-switch:hover .dshmd-track {\n  filter: brightness(1.06);\n}\n\n.dshmd-switch:focus {\n  outline: none;\n}\n\n.dshmd-switch:focus-visible {\n  outline: 2px solid var(--dshmd-ring);\n  outline-offset: 2px;\n}\n\n.dshmd-track {\n  position: relative;\n  display: inline-flex;\n  align-items: center;\n  width: 42px;\n  height: 24px;\n  padding: 3px;\n  border-radius: 999px;\n  background: var(--dshmd-track-off);\n}\n\n.dshmd-switch[aria-checked="true"] .dshmd-track {\n  background: var(--dshmd-accent);\n}\n\n.dshmd-knob {\n  display: block;\n  width: 18px;\n  height: 18px;\n  border-radius: 999px;\n  background: #ffffff;\n  box-shadow: 0 1px 3px rgba(0, 0, 0, .24);\n  transform: translateX(0);\n}\n\n.dshmd-switch[aria-checked="true"] .dshmd-knob {\n  transform: translateX(18px);\n}\n\n@media (prefers-reduced-motion: no-preference) {\n  .dshmd-track {\n    transition: background-color .16s ease;\n  }\n  .dshmd-knob {\n    transition: transform .16s ease;\n  }\n  .dshmd-seg-btn {\n    transition: background-color .16s ease, color .16s ease, box-shadow .16s ease;\n  }\n}\n\n.dshmd-row--choice {\n  flex-wrap: wrap;\n}\n\n.dshmd-row--choice .dshmd-row-body {\n  min-width: min(190px, calc(100% - 52px));\n}\n\n.dshmd-seg {\n  display: inline-flex;\n  align-items: center;\n  flex: none;\n  gap: 2px;\n  margin-left: auto;\n  max-width: 100%;\n  padding: 3px;\n  border: 1px solid var(--dshmd-border);\n  border-radius: 12px;\n  background: var(--dshmd-hover);\n}\n\n.dshmd-seg-btn {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  flex: 0 0 auto;\n  min-width: 44px;\n  min-height: 44px;\n  padding: 0 11px;\n  border: 0;\n  border-radius: 9px;\n  background: transparent;\n  color: var(--dshmd-muted);\n  font-family: inherit;\n  font-size: 12.5px;\n  font-weight: 500;\n  line-height: 1;\n  white-space: nowrap;\n  cursor: pointer;\n  -webkit-tap-highlight-color: transparent;\n}\n\n@media (pointer: coarse) {\n  .dshmd-seg-btn {\n    min-height: 44px;\n    padding: 0 12px;\n  }\n}\n\n@media (max-width: 460px) {\n  .dshmd-seg {\n    width: 100%;\n    margin-left: 0;\n  }\n  .dshmd-seg-btn {\n    flex: 1 1 0;\n    min-height: 44px;\n    padding: 0 8px;\n  }\n}\n\n.dshmd-seg-btn:hover {\n  color: var(--dshmd-fg);\n}\n\n.dshmd-seg-btn[aria-checked="true"] {\n  background: var(--dsw-alias-card-fill, #ffffff);\n  color: var(--dshmd-accent);\n  font-weight: 600;\n  box-shadow: 0 1px 2px rgba(15, 23, 42, .12);\n}\n\nbody[data-ds-dark-theme] .dshmd-seg-btn[aria-checked="true"] {\n  background: var(--dsw-alias-card-fill, #262a33);\n  color: var(--dshmd-accent);\n  box-shadow: 0 1px 3px rgba(0, 0, 0, .35);\n}\n\n.dshmd-seg-btn:focus {\n  outline: none;\n}\n\n.dshmd-seg-btn:focus-visible {\n  outline: 2px solid var(--dshmd-ring);\n  outline-offset: 1px;\n}\n\n.dshmd-sr {\n  position: absolute;\n  width: 1px;\n  height: 1px;\n  margin: -1px;\n  padding: 0;\n  overflow: hidden;\n  clip: rect(0 0 0 0);\n  white-space: nowrap;\n  border: 0;\n}\n\n@media (forced-colors: active) {\n  .dshmd-track {\n    border: 1px solid ButtonText;\n  }\n  .dshmd-knob {\n    background: ButtonText;\n  }\n}\n';
      
      // src/footnote.js
      var footnote_exports = {};
      __export(footnote_exports, {
        ATTR: () => ATTR,
        BACK_ATTR: () => BACK_ATTR,
        BACK_ID: () => BACK_ID,
        LI_ATTR: () => LI_ATTR,
        MARK_ATTR: () => MARK_ATTR,
        NS: () => NS,
        NUM_ATTR: () => NUM_ATTR,
        STYLE_ID: () => STYLE_ID,
        TIP_ID: () => TIP_ID,
        cardContent: () => cardContent,
        de: () => de2,
        dictionaries: () => dictionaries2,
        en: () => en2,
        es: () => es2,
        fr: () => fr2,
        install: () => install,
        ja: () => ja2,
        ko: () => ko2,
        pairFootnotes: () => pairFootnotes,
        placeCard: () => placeCard,
        pt: () => pt2,
        ru: () => ru2,
        zh: () => zh2
      });
      var NS = "footnote-hover";
      var ATTR = "data-fn-hover";
      var LI_ATTR = "data-fn-li";
      var BACK_ATTR = "data-fn-backref";
      var NUM_ATTR = "data-fn-backnum";
      var MARK_ATTR = "data-fn-arrived";
      var STYLE_ID = "local-footnote-hover-style";
      var TIP_ID = "local-footnote-hover-tip";
      var BACK_ID = "local-footnote-hover-back";
      var EDGE = 8;
      var GAP = 6;
      var SHOW_DELAY = 180;
      var HIDE_DELAY = 250;
      var MARK_TIME = 1600;
      var ARROW = "↩";
      var en2 = {
        label: "Footnote {n}",
        goTo: "Go to footnote",
        backToText: "Back to text",
        backTo: "Back to reference {k}",
        backToOnly: "Back to reference"
      };
      var ko2 = {
        label: "각주 {n}",
        goTo: "각주로 가기",
        backToText: "본문으로",
        backTo: "본문 {k}번째 위치로 돌아가기",
        backToOnly: "본문으로 돌아가기"
      };
      var zh2 = {
        label: "脚注 {n}",
        goTo: "跳到脚注",
        backToText: "返回正文",
        backTo: "返回正文第 {k} 处",
        backToOnly: "返回正文"
      };
      var ja2 = {
        label: "脚注 {n}",
        goTo: "脚注へ移動",
        backToText: "本文へ",
        backTo: "本文の {k} 番目に戻る",
        backToOnly: "本文に戻る"
      };
      var es2 = {
        label: "Nota al pie {n}",
        goTo: "Ir a la nota al pie",
        backToText: "Volver al texto",
        backTo: "Volver a la referencia {k}",
        backToOnly: "Volver a la referencia"
      };
      var fr2 = {
        label: "Note de bas de page {n}",
        goTo: "Aller à la note",
        backToText: "Retour au texte",
        backTo: "Retour à la référence {k}",
        backToOnly: "Retour à la référence"
      };
      var de2 = {
        label: "Fußnote {n}",
        goTo: "Zur Fußnote",
        backToText: "Zurück zum Text",
        backTo: "Zurück zu Verweis {k}",
        backToOnly: "Zurück zum Verweis"
      };
      var ru2 = {
        label: "Сноска {n}",
        goTo: "Перейти к сноске",
        backToText: "К тексту",
        backTo: "Вернуться к ссылке {k}",
        backToOnly: "Вернуться к ссылке"
      };
      var pt2 = {
        label: "Nota de rodapé {n}",
        goTo: "Ir para a nota de rodapé",
        backToText: "Voltar ao texto",
        backTo: "Voltar à referência {k}",
        backToOnly: "Voltar à referência"
      };
      var dictionaries2 = { en: en2, ko: ko2, zh: zh2, ja: ja2, es: es2, fr: fr2, de: de2, ru: ru2, pt: pt2 };
      var fill2 = (template, params) => template.replace(/\{(\w+)\}/g, (m, name) => params && name in params ? String(params[name]) : m);
      var fallbackT = (key, params) => fill2(en2[key] ?? key, params);
      var ICON_BACK = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11"/></svg>';
      var ICON_DOWN = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 5v14"/><path d="m19 12-7 7-7-7"/></svg>';
      var CSS = `
      sup[${ATTR}],sup[${BACK_ATTR}]{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;font-weight:600;line-height:1;font-variant-numeric:tabular-nums;border-radius:999px;text-decoration:none;cursor:pointer;user-select:none;-webkit-user-select:none;color:var(--dsw-alias-link,var(--dsw-static-deepseek-600,#3558b5));background:var(--dsw-alias-state-business-tertiary,rgba(61,123,224,.1));border:1px solid color-mix(in srgb,var(--dsw-alias-link,#3558b5) 18%,transparent)}
      sup[${ATTR}]{min-width:1.45em;height:1.45em;padding:0 .38em;margin:0 1px 0 2px;vertical-align:super;font-size:.72em}
      sup[${BACK_ATTR}]{min-width:1.6em;height:1.6em;padding:0 .48em;margin:0 2px;vertical-align:baseline;font-size:.78em}
      sup[${BACK_ATTR}][data-fn-single]{padding:0 .6em}
      li[${LI_ATTR}] sup[${BACK_ATTR}]:first-of-type{margin-left:6px}
      body[data-ds-dark-theme] sup[${ATTR}],body[data-ds-dark-theme] sup[${BACK_ATTR}]{color:var(--dsw-alias-link,#7aaaff);background:var(--dsw-alias-state-business-tertiary,rgba(122,170,255,.15));border-color:color-mix(in srgb,var(--dsw-alias-link,#7aaaff) 24%,transparent)}
      sup[${ATTR}]:hover,sup[${BACK_ATTR}]:hover{background:color-mix(in srgb,var(--dsw-alias-link,#3558b5) 18%,transparent);border-color:color-mix(in srgb,var(--dsw-alias-link,#3558b5) 36%,transparent)}
      sup[${ATTR}][aria-expanded=true]{background:var(--dsw-static-deepseek-600,#3558b5);border-color:var(--dsw-static-deepseek-600,#3558b5);color:#fff}
      body[data-ds-dark-theme] sup[${ATTR}]:hover,body[data-ds-dark-theme] sup[${BACK_ATTR}]:hover{background:color-mix(in srgb,var(--dsw-alias-link,#7aaaff) 24%,transparent);border-color:color-mix(in srgb,var(--dsw-alias-link,#7aaaff) 42%,transparent)}
      body[data-ds-dark-theme] sup[${ATTR}][aria-expanded=true]{background:var(--dsw-alias-link,#7aaaff);border-color:var(--dsw-alias-link,#7aaaff);color:#0f172a}
      sup[${ATTR}]:focus-visible,sup[${BACK_ATTR}]:focus-visible,#${BACK_ID}:focus-visible,#${TIP_ID} .fn-hover-go button:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3d7be0));outline-offset:2px}
      section[data-footnotes]:has(li[${LI_ATTR}]){margin-top:20px;padding-top:14px;border-top:1px solid var(--dsw-alias-border-l1,rgba(15,23,42,.1))}
      body[data-ds-dark-theme] section[data-footnotes]:has(li[${LI_ATTR}]){border-top-color:var(--dsw-alias-border-l1,rgba(255,255,255,.12))}
      li[${LI_ATTR}]{scroll-margin:72px 0;padding:4px 8px;margin:2px -8px;border-radius:8px}
      li[${LI_ATTR}]:focus{outline:none}
      li[${LI_ATTR}][data-fn-hot]{cursor:pointer}
      sup[${ATTR}]{scroll-margin:72px 0}
      [${MARK_ATTR}]{background:var(--dsw-alias-state-business-tertiary,rgba(61,123,224,.1));outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3d7be0))!important;outline-offset:2px;border-radius:8px}
      sup[${MARK_ATTR}]{outline-offset:2px;border-radius:999px}
      @keyframes fn-card-in{from{opacity:0}to{opacity:1}}
      @media (prefers-reduced-motion:no-preference){
        sup[${ATTR}],sup[${BACK_ATTR}],li[${LI_ATTR}],#${TIP_ID} .fn-hover-go button,#${BACK_ID}{transition:background-color .14s ease,border-color .14s ease,color .14s ease}
        [${MARK_ATTR}]{transition:outline-color .3s ease,background-color .3s ease}
        #${TIP_ID}[data-kind=card]{animation:fn-card-in .14s cubic-bezier(.16,1,.3,1)}
        #${BACK_ID}{transition:opacity .12s ease,background-color .14s ease,border-color .14s ease}
      }
      #${TIP_ID},#${BACK_ID}{--fn-bg:var(--dsw-specific-menu,var(--dsw-alias-card-fill,#ffffff));--fn-bg-sub:var(--dsw-alias-bg-layer-2,rgba(15,23,42,.035));--fn-fg:var(--dsw-alias-label-primary,#1f2329);--fn-fg-muted:var(--dsw-alias-label-secondary,#5a6270);--fn-link:var(--dsw-alias-link,var(--dsw-static-deepseek-600,#3558b5));--fn-accent-soft:var(--dsw-alias-state-business-tertiary,rgba(61,123,224,.1));--fn-border:var(--dsw-alias-border-l1,rgba(15,23,42,.12));--fn-hover:var(--dsw-alias-interactive-bg-hover,rgba(38,49,72,.06));--fn-shadow:var(--dsw-elevation-panel,var(--dsw-shadow-lv3,0 12px 32px rgba(15,23,42,.14),0 2px 6px rgba(15,23,42,.06)));--fn-ring:var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3d7be0))}
      body[data-ds-dark-theme] #${TIP_ID},body[data-ds-dark-theme] #${BACK_ID}{--fn-bg:var(--dsw-specific-menu,var(--dsw-alias-card-fill,#1f2329));--fn-bg-sub:var(--dsw-alias-bg-layer-2,rgba(255,255,255,.05));--fn-fg:var(--dsw-alias-label-primary,#f1f3f5);--fn-fg-muted:var(--dsw-alias-label-secondary,#a6adb7);--fn-link:var(--dsw-alias-link,#7aaaff);--fn-accent-soft:var(--dsw-alias-state-business-tertiary,rgba(122,170,255,.15));--fn-border:var(--dsw-alias-border-l1,rgba(255,255,255,.14));--fn-hover:var(--dsw-alias-interactive-bg-hover,rgba(255,255,255,.09));--fn-shadow:var(--dsw-elevation-panel,var(--dsw-shadow-lv3,0 14px 36px rgba(0,0,0,.48),0 2px 8px rgba(0,0,0,.28)))}
      #${TIP_ID}{position:fixed;z-index:2147483000;box-sizing:border-box;left:0;top:0;max-width:min(560px,calc(100vw - ${EDGE * 2}px));max-height:min(60vh,calc(100vh - ${EDGE * 2}px));border-radius:var(--dsw-radius-lg,14px);border:1px solid var(--fn-border);background:var(--fn-bg);color:var(--fn-fg);box-shadow:var(--fn-shadow);backdrop-filter:var(--dsw-menu-backdrop-filter,none);font-family:var(--dsw-font-family,system-ui,-apple-system,sans-serif);font-size:13.5px;line-height:1.62;text-align:left;word-break:keep-all;overflow-wrap:anywhere}
      #${TIP_ID}[data-kind=card]{display:flex;flex-direction:column;min-width:min(230px,calc(100vw - ${EDGE * 2}px));overflow:hidden;padding:0}
      #${TIP_ID}[data-kind=hint]{padding:5px 11px;border-radius:999px;font-size:12px;font-weight:500;line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      #${TIP_ID}[hidden]{display:none!important}
      #${TIP_ID} .fn-hover-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex:none;padding:10px 14px 2px}
      #${TIP_ID} .fn-hover-label{display:inline-flex;align-items:center;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:600;line-height:1.35;letter-spacing:.01em;font-variant-numeric:tabular-nums;color:var(--fn-link);background:var(--fn-accent-soft)}
      #${TIP_ID} .fn-hover-body{flex:1 1 auto;min-height:0;overflow:auto;overscroll-behavior:contain;padding:6px 14px 10px;scrollbar-width:thin;scrollbar-color:var(--dsh-scrollbar-thumb,var(--dsw-alias-scrollbar-bg-l2,rgba(127,127,127,.35))) transparent}
      #${TIP_ID} .fn-hover-body p{margin:0}
      #${TIP_ID} .fn-hover-body p+p{margin-top:8px}
      #${TIP_ID} .fn-hover-body ul,#${TIP_ID} .fn-hover-body ol{margin:6px 0;padding-left:18px}
      #${TIP_ID} .fn-hover-body li+li{margin-top:3px}
      #${TIP_ID} .fn-hover-body blockquote{margin:6px 0;padding:2px 0 2px 10px;border-left:2px solid var(--fn-border);color:var(--fn-fg-muted)}
      #${TIP_ID} .fn-hover-body code{padding:1px 5px;border-radius:5px;background:var(--fn-hover);font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:.88em}
      #${TIP_ID} .fn-hover-body pre{margin:6px 0;padding:8px 10px;border-radius:8px;background:var(--fn-hover);overflow-x:auto}
      #${TIP_ID} .fn-hover-body pre code{padding:0;background:transparent}
      #${TIP_ID} .fn-hover-body a{color:var(--fn-link);font-weight:500;text-decoration:underline;text-decoration-color:color-mix(in srgb,currentColor 38%,transparent);text-underline-offset:3px}
      #${TIP_ID} .fn-hover-body a:hover{text-decoration-color:currentColor}
      #${TIP_ID} .fn-hover-body a:focus-visible{outline:2px solid var(--fn-ring);outline-offset:2px;border-radius:3px}
      #${TIP_ID} .fn-hover-body svg{display:inline-block;vertical-align:-.25em;flex:none;margin-right:5px}
      #${TIP_ID} .fn-hover-go{display:flex;justify-content:flex-end;flex:none;padding:2px 12px 10px}
      #${TIP_ID} .fn-hover-go button,#${BACK_ID}{display:inline-flex;align-items:center;justify-content:center;gap:5px;margin:0;font:inherit;font-size:12px;font-weight:500;line-height:1;white-space:nowrap;cursor:pointer}
      #${TIP_ID} .fn-hover-go button{min-height:28px;padding:0 10px;border:1px solid var(--fn-border);border-radius:999px;background:var(--fn-bg-sub);color:var(--fn-fg-muted)}
      #${TIP_ID} .fn-hover-go button:hover{background:var(--fn-hover);color:var(--fn-link);border-color:color-mix(in srgb,var(--fn-link) 35%,transparent)}
      #${TIP_ID} .fn-hover-go button svg,#${BACK_ID} svg{display:block;vertical-align:0;flex:none;margin:0;color:var(--fn-link)}
      #${BACK_ID}{position:fixed;z-index:2147483000;left:0;top:0;box-sizing:border-box;height:28px;padding:0 11px;border:1px solid var(--fn-border);border-radius:999px;background:color-mix(in srgb,var(--fn-bg) 92%,transparent);color:var(--fn-fg);box-shadow:var(--fn-shadow);backdrop-filter:blur(10px);font-family:var(--dsw-font-family,system-ui,-apple-system,sans-serif)}
      #${BACK_ID}:hover{background:var(--fn-bg);border-color:color-mix(in srgb,var(--fn-link) 35%,transparent);color:var(--fn-link)}
      #${BACK_ID}[hidden]{display:none!important}
      @media (pointer:coarse){#${TIP_ID} .fn-hover-go button,#${BACK_ID}{min-height:44px;height:auto;padding:0 14px}}
      `;
      function definitionItems(section) {
        const list = Array.from(section.children).find((el) => el.tagName === "OL");
        return list ? Array.from(list.children).filter((el) => el.tagName === "LI") : [];
      }
      function referenceNumbers(section) {
        const root = section.parentElement;
        if (!root) return [];
        return Array.from(root.querySelectorAll("sup")).filter((sup) => {
          if (section.contains(sup) || sup.closest("section[data-footnotes]")) return false;
          if (sup.children.length > 0 || !/^\d{1,3}$/.test(sup.textContent.trim())) return false;
          let el = sup.parentElement;
          while (el && el !== root) {
            if (Array.from(el.children).some((c) => c.matches("section[data-footnotes]"))) return false;
            el = el.parentElement;
          }
          return true;
        });
      }
      function pairFootnotes(doc) {
        const pairs = [];
        for (const section of doc.querySelectorAll("section[data-footnotes]")) {
          const items = definitionItems(section);
          if (items.length === 0) continue;
          for (const sup of referenceNumbers(section)) {
            const li = items[Number(sup.textContent.trim()) - 1];
            if (li) pairs.push([sup, li]);
          }
        }
        return pairs;
      }
      function arrowNodes(root, doc) {
        const walker = doc.createTreeWalker(
          root,
          4
          /* NodeFilter.SHOW_TEXT */
        );
        const nodes = [];
        while (walker.nextNode()) if (walker.currentNode.nodeValue.includes(ARROW)) nodes.push(walker.currentNode);
        return nodes;
      }
      function isBackNumber(sup) {
        if (sup.hasAttribute(NUM_ATTR) || sup.hasAttribute(BACK_ATTR)) return true;
        const prev = sup.previousSibling;
        return !!(prev && prev.nodeType === 3 && /↩\s*$/.test(prev.nodeValue));
      }
      function cardContent(li, doc) {
        const copy = li.cloneNode(true);
        copy.removeAttribute("id");
        for (const el of copy.querySelectorAll("[id]")) el.removeAttribute("id");
        for (const sup of Array.from(copy.querySelectorAll("sup"))) if (isBackNumber(sup)) sup.remove();
        for (const node of arrowNodes(copy, doc)) node.nodeValue = node.nodeValue.replace(/\s*↩/g, "");
        for (const el of copy.querySelectorAll(`[${ATTR}],[${BACK_ATTR}]`)) {
          for (const a of [ATTR, BACK_ATTR, "tabindex", "role", "aria-label"]) el.removeAttribute(a);
        }
        const frag = doc.createDocumentFragment();
        while (copy.firstChild) frag.appendChild(copy.firstChild);
        return frag;
      }
      function placeCard(anchor, card, view) {
        const width = Math.min(card.width, view.width - EDGE * 2);
        const height = Math.min(card.height, view.height - EDGE * 2);
        let left = anchor.left + anchor.width / 2 - width / 2;
        left = Math.max(EDGE, Math.min(left, view.width - EDGE - width));
        let top = anchor.top - GAP - height;
        let side = "above";
        if (top < EDGE) {
          top = anchor.bottom + GAP;
          side = "below";
          if (top + height > view.height - EDGE) {
            const roomAbove = anchor.top - GAP - EDGE;
            const roomBelow = view.height - EDGE - (anchor.bottom + GAP);
            if (roomAbove > roomBelow) {
              side = "above";
              top = EDGE;
              return { left, top, side, maxHeight: Math.max(48, roomAbove) };
            }
            return { left, top, side, maxHeight: Math.max(48, roomBelow) };
          }
        }
        return { left, top, side, maxHeight: null };
      }
      function escapeHtml(text) {
        return String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
      }
      function install(win, i18n = {}) {
        const doc = win.document;
        if (!doc || !doc.head || !doc.body) return () => {
        };
        const t = i18n.t || fallbackT;
        const owners = /* @__PURE__ */ new WeakMap();
        const uses = /* @__PURE__ */ new WeakMap();
        const hiddenArrows = /* @__PURE__ */ new Map();
        const reduceMotion = () => !!win.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
        const style = doc.createElement("style");
        style.id = STYLE_ID;
        style.textContent = CSS;
        doc.head.appendChild(style);
        const tip = doc.createElement("div");
        tip.id = TIP_ID;
        tip.setAttribute("role", "tooltip");
        tip.hidden = true;
        doc.body.appendChild(tip);
        const backButton = doc.createElement("button");
        backButton.id = BACK_ID;
        backButton.type = "button";
        backButton.hidden = true;
        doc.body.appendChild(backButton);
        let current = null;
        let showTimer = 0;
        let hideTimer = 0;
        let markTimer = 0;
        let marked = null;
        let lastPointer = "mouse";
        let openAtDown = null;
        let trip = null;
        function labelReference(sup) {
          sup.setAttribute("aria-label", t("label", { n: sup.textContent.trim() }));
        }
        function labelBack(sup, k, only) {
          sup.setAttribute("aria-label", only ? t("backToOnly") : t("backTo", { k }));
        }
        function decorateItem(li) {
          if (!li.hasAttribute(LI_ATTR)) {
            li.setAttribute(LI_ATTR, "");
            li.tabIndex = -1;
          }
          const repeats = Array.from(li.querySelectorAll("sup")).filter((s) => !s.hasAttribute(NUM_ATTR) && isBackNumber(s));
          const single = repeats.length === 0;
          let ours = li.querySelector(`sup[${NUM_ATTR}]`);
          if (!ours) {
            const first = arrowNodes(li, doc)[0];
            if (first && /↩\s*$/.test(first.nodeValue) && first.parentNode) {
              ours = doc.createElement("sup");
              ours.setAttribute(NUM_ATTR, "");
              first.parentNode.insertBefore(ours, first.nextSibling);
            }
          }
          if (ours) {
            if (single) {
              ours.setAttribute("data-fn-single", "");
              if (ours.textContent !== t("backToText")) ours.textContent = t("backToText");
            } else {
              ours.removeAttribute("data-fn-single");
              if (ours.textContent !== "1") ours.textContent = "1";
            }
          }
          const repeatSet = new Set(repeats);
          const numbers = Array.from(li.querySelectorAll("sup")).filter((s) => s === ours || repeatSet.has(s));
          numbers.forEach((sup, i) => {
            const k = i + 1;
            if (sup.getAttribute(BACK_ATTR) !== String(k)) {
              sup.setAttribute(BACK_ATTR, String(k));
              sup.setAttribute("role", "link");
              sup.tabIndex = 0;
            }
            labelBack(sup, k, single);
          });
          for (const node of arrowNodes(li, doc)) {
            if (!hiddenArrows.has(node)) hiddenArrows.set(node, node.nodeValue);
            node.nodeValue = node.nodeValue.replace(/\s*↩\s*/g, "");
          }
        }
        function decorate() {
          for (const node of hiddenArrows.keys()) if (!node.isConnected) hiddenArrows.delete(node);
          const byItem = /* @__PURE__ */ new Map();
          for (const [sup, li] of pairFootnotes(doc)) {
            owners.set(sup, li);
            if (!byItem.has(li)) byItem.set(li, []);
            byItem.get(li).push(sup);
            if (!sup.hasAttribute(ATTR)) {
              sup.setAttribute(ATTR, "");
              sup.tabIndex = 0;
              sup.setAttribute("role", "link");
              labelReference(sup);
            }
          }
          for (const [li, sups] of byItem) {
            uses.set(li, sups);
            decorateItem(li);
          }
        }
        function relabel() {
          for (const sup of doc.querySelectorAll(`sup[${ATTR}]`)) labelReference(sup);
          for (const sup of doc.querySelectorAll(`sup[${BACK_ATTR}]`)) {
            if (sup.hasAttribute("data-fn-single")) sup.textContent = t("backToText");
            const li = itemOf(sup);
            const single = (uses.get(li) || []).length <= 1;
            labelBack(sup, Number(sup.getAttribute(BACK_ATTR)), single);
          }
          if (!backButton.hidden) fillBackButton();
          if (current instanceof win.Element && !tip.hidden && tip.dataset.kind === "card") show(current);
        }
        function position(anchorRect) {
          tip.style.maxHeight = "";
          tip.style.left = "0px";
          tip.style.top = "0px";
          const r = tip.getBoundingClientRect();
          const view = { width: doc.documentElement.clientWidth, height: doc.documentElement.clientHeight };
          const spot = placeCard(anchorRect, { width: r.width, height: r.height }, view);
          tip.style.left = `${Math.round(spot.left)}px`;
          tip.style.top = `${Math.round(spot.top)}px`;
          if (spot.maxHeight !== null) tip.style.maxHeight = `${Math.floor(spot.maxHeight)}px`;
          tip.dataset.side = spot.side;
        }
        function release() {
          if (current instanceof win.Element) {
            current.setAttribute("aria-expanded", "false");
            current.removeAttribute("aria-describedby");
          }
        }
        function show(sup) {
          const li = owners.get(sup);
          if (!li || !sup.isConnected) return;
          win.clearTimeout(hideTimer);
          win.clearTimeout(showTimer);
          if (current !== sup) release();
          current = sup;
          {
            const head = doc.createElement("div");
            head.className = "fn-hover-head";
            const label = doc.createElement("span");
            label.className = "fn-hover-label";
            label.textContent = t("label", { n: sup.textContent.trim() });
            head.appendChild(label);
            const body = doc.createElement("div");
            body.className = "fn-hover-body";
            body.appendChild(cardContent(li, doc));
            const go = doc.createElement("div");
            go.className = "fn-hover-go";
            const button = doc.createElement("button");
            button.type = "button";
            button.tabIndex = -1;
            button.dataset.fnGo = "";
            button.innerHTML = `<span>${escapeHtml(t("goTo"))}</span>${ICON_DOWN}`;
            go.appendChild(button);
            tip.replaceChildren(head, body, go);
          }
          tip.dataset.kind = "card";
          tip.hidden = false;
          sup.setAttribute("aria-expanded", "true");
          sup.setAttribute("aria-describedby", TIP_ID);
          position(sup.getBoundingClientRect());
        }
        function showHint(anchorRect, text, key) {
          win.clearTimeout(hideTimer);
          win.clearTimeout(showTimer);
          release();
          current = key;
          tip.replaceChildren(doc.createTextNode(text));
          tip.dataset.kind = "hint";
          tip.hidden = false;
          position(anchorRect);
        }
        function hide() {
          win.clearTimeout(hideTimer);
          win.clearTimeout(showTimer);
          release();
          current = null;
          tip.hidden = true;
          tip.replaceChildren();
        }
        function hideSoon() {
          win.clearTimeout(showTimer);
          win.clearTimeout(hideTimer);
          hideTimer = win.setTimeout(hide, HIDE_DELAY);
        }
        function showSoon(sup) {
          win.clearTimeout(hideTimer);
          if (current === sup && !tip.hidden) return;
          win.clearTimeout(showTimer);
          if (!tip.hidden && tip.dataset.kind === "card") return show(sup);
          showTimer = win.setTimeout(() => show(sup), SHOW_DELAY);
        }
        function mark(el) {
          if (marked) marked.removeAttribute(MARK_ATTR);
          win.clearTimeout(markTimer);
          marked = el;
          el.setAttribute(MARK_ATTR, "");
          markTimer = win.setTimeout(() => {
            el.removeAttribute(MARK_ATTR);
            if (marked === el) marked = null;
          }, MARK_TIME);
        }
        function land(el) {
          el.scrollIntoView({ block: "center", inline: "nearest", behavior: reduceMotion() ? "auto" : "smooth" });
          mark(el);
          el.focus({ preventScroll: true });
        }
        function jumpToFootnote(sup) {
          const li = owners.get(sup);
          if (!li) return;
          hide();
          trip = { from: sup, to: li };
          land(li);
          showBackButton();
        }
        function jumpBack(target) {
          hide();
          hideBackButton();
          if (target && target.isConnected) land(target);
        }
        function useOf(li, k) {
          const list = (uses.get(li) || []).filter((s) => s.isConnected);
          return list[k - 1] || list[0] || null;
        }
        function fillBackButton() {
          backButton.innerHTML = `${ICON_BACK}<span>${escapeHtml(t("backToText"))}</span>`;
          backButton.setAttribute("aria-label", trip ? t("backTo", { k: indexOfUse(trip.from) }) : t("backToText"));
        }
        function indexOfUse(sup) {
          const li = owners.get(sup);
          const list = li ? uses.get(li) || [] : [];
          return Math.max(1, list.indexOf(sup) + 1);
        }
        function showBackButton() {
          fillBackButton();
          backButton.hidden = false;
          placeBackButton();
        }
        function textRects(li) {
          const rects = [];
          for (const el of [li.previousElementSibling, li, li.nextElementSibling]) {
            if (!el) continue;
            const walker = doc.createTreeWalker(
              el,
              4
              /* SHOW_TEXT */
            );
            while (walker.nextNode()) {
              if (!walker.currentNode.nodeValue.trim()) continue;
              const range = doc.createRange();
              range.selectNodeContents(walker.currentNode);
              for (const r of range.getClientRects()) if (r.width > 0 && r.height > 0) rects.push(r);
            }
            for (const pic of el.querySelectorAll("svg, img")) {
              const r = pic.getBoundingClientRect();
              if (r.width > 0 && r.height > 0) rects.push(r);
            }
          }
          return rects;
        }
        function placeBackButton() {
          if (backButton.hidden || !trip) return;
          if (!trip.to.isConnected || !(trip.from && trip.from.isConnected)) return hideBackButton();
          const li = trip.to.getBoundingClientRect();
          const view = { width: doc.documentElement.clientWidth, height: doc.documentElement.clientHeight };
          if (li.bottom < 0 || li.top > view.height) {
            backButton.style.visibility = "hidden";
            return;
          }
          backButton.style.visibility = "";
          backButton.style.left = "0px";
          backButton.style.top = "0px";
          const b = backButton.getBoundingClientRect();
          const rects = textRects(trip.to);
          const clear = (x, y) => x >= EDGE && y >= EDGE && x + b.width <= view.width - EDGE && y + b.height <= view.height - EDGE && rects.every((r) => x + b.width + 4 <= r.left || x - 4 >= r.right || y + b.height + 2 <= r.top || y - 2 >= r.bottom);
          const own = rects.filter((r) => r.top >= li.top - 1 && r.bottom <= li.bottom + 1).sort((a, b2) => a.top - b2.top || a.left - b2.left);
          const firstLine = own[0] || li;
          const lastTop = own.length ? own[own.length - 1].top : li.top;
          const lastRow = own.filter((r) => Math.abs(r.top - lastTop) < 4);
          const lastLine = lastRow.length ? { top: Math.min(...lastRow.map((r) => r.top)), height: Math.max(...lastRow.map((r) => r.height)), right: Math.max(...lastRow.map((r) => r.right)) } : li;
          const right = Math.min(li.right, view.width - EDGE) - b.width - 4;
          const spots = [
            [right, firstLine.top + (firstLine.height - b.height) / 2],
            [right, lastLine.top + (lastLine.height - b.height) / 2],
            [lastLine.right + 12, lastLine.top + (lastLine.height - b.height) / 2],
            [li.left, li.bottom + GAP],
            [li.left, li.top - GAP - b.height]
          ];
          let spot = spots.find(([x, y]) => clear(x, y));
          if (!spot) {
            const [x, y] = spots[3];
            spot = [Math.max(EDGE, Math.min(x, view.width - EDGE - b.width)), Math.max(EDGE, Math.min(y, view.height - EDGE - b.height))];
          }
          backButton.style.left = `${Math.round(spot[0])}px`;
          backButton.style.top = `${Math.round(spot[1])}px`;
        }
        function hideBackButton() {
          backButton.hidden = true;
          trip = null;
        }
        function backrefAt(li, x, y) {
          let k = 0;
          const pad = 3;
          for (const node of arrowNodes(li, doc)) {
            const text = node.nodeValue;
            for (let i = text.indexOf(ARROW); i >= 0; i = text.indexOf(ARROW, i + 1)) {
              k++;
              const range = doc.createRange();
              range.setStart(node, i);
              range.setEnd(node, i + ARROW.length);
              const r = range.getBoundingClientRect();
              if (x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad) return { k, rect: r };
            }
          }
          return null;
        }
        const supOf = (target) => target instanceof win.Element ? target.closest(`sup[${ATTR}]`) : null;
        const backSupOf = (target) => target instanceof win.Element ? target.closest(`sup[${BACK_ATTR}]`) : null;
        const itemOf = (target) => target instanceof win.Element ? target.closest(`li[${LI_ATTR}]`) : null;
        const backLabel = (li, k) => (uses.get(li) || []).length > 1 ? t("backTo", { k }) : t("backToOnly");
        const listeners = [
          ["pointerdown", (e) => {
            lastPointer = e.pointerType || "mouse";
            const sup = supOf(e.target);
            openAtDown = sup && current === sup && !tip.hidden ? sup : null;
          }],
          ["pointerover", (e) => {
            if (e.pointerType === "touch") return;
            const sup = supOf(e.target);
            if (sup) return showSoon(sup);
            const back = backSupOf(e.target);
            if (back) {
              const li = itemOf(back);
              return showHint(back.getBoundingClientRect(), backLabel(li, Number(back.getAttribute(BACK_ATTR))), back);
            }
            if (tip.contains(e.target)) win.clearTimeout(hideTimer);
          }],
          ["pointerout", (e) => {
            if (e.pointerType === "touch") return;
            const from = supOf(e.target) || backSupOf(e.target) || (tip.contains(e.target) ? tip : null);
            if (!from) return;
            const to = e.relatedTarget;
            if (to && (tip.contains(to) || current instanceof win.Element && current.contains(to))) return;
            if (tip.dataset.kind === "hint") return hide();
            hideSoon();
          }],
          ["pointermove", (e) => {
            if (e.pointerType === "touch") return;
            const li = itemOf(e.target);
            if (!li || backSupOf(e.target)) return;
            const hit = backrefAt(li, e.clientX, e.clientY);
            if (hit) {
              li.setAttribute("data-fn-hot", "");
              const key = `${hit.k}@${Math.round(hit.rect.left)},${Math.round(hit.rect.top)}`;
              if (current !== key) showHint(hit.rect, backLabel(li, hit.k), key);
            } else {
              li.removeAttribute("data-fn-hot");
              if (typeof current === "string") hide();
            }
          }],
          ["focusin", (e) => {
            const sup = supOf(e.target);
            if (sup) return show(sup);
            const back = backSupOf(e.target);
            if (back) showHint(back.getBoundingClientRect(), backLabel(itemOf(back), Number(back.getAttribute(BACK_ATTR))), back);
          }],
          ["focusout", (e) => {
            const to = e.relatedTarget;
            if (to && (tip.contains(to) || current instanceof win.Element && current.contains(to))) return;
            if (supOf(e.target) || backSupOf(e.target) || tip.contains(e.target)) hideSoon();
          }],
          ["click", (e) => {
            if (e.target instanceof win.Element && e.target.closest("[data-fn-go]")) {
              e.preventDefault();
              const sup2 = current instanceof win.Element ? current : null;
              if (sup2) jumpToFootnote(sup2);
              return;
            }
            if (backButton.contains(e.target)) {
              e.preventDefault();
              return jumpBack(trip && trip.from);
            }
            const sup = supOf(e.target);
            if (sup) {
              e.preventDefault();
              if (lastPointer === "touch" && openAtDown !== sup) return show(sup);
              return jumpToFootnote(sup);
            }
            const back = backSupOf(e.target);
            if (back) {
              e.preventDefault();
              return jumpBack(useOf(itemOf(back), Number(back.getAttribute(BACK_ATTR))));
            }
            const li = itemOf(e.target);
            if (li) {
              const hit = backrefAt(li, e.clientX, e.clientY);
              if (hit) {
                e.preventDefault();
                return jumpBack(useOf(li, hit.k));
              }
            }
            if (current && !tip.contains(e.target)) hide();
            if (!backButton.hidden && !(trip && trip.to.contains(e.target))) hideBackButton();
          }],
          ["keydown", (e) => {
            if (e.key === "Escape") {
              if (current) {
                const back2 = current instanceof win.Element ? current : null;
                hide();
                if (back2 && (doc.activeElement === back2 || tip.contains(doc.activeElement))) back2.focus();
                return;
              }
              if (!backButton.hidden) hideBackButton();
              return;
            }
            if (e.key !== "Enter" && e.key !== " " && e.key !== "Backspace") return;
            const sup = supOf(e.target);
            if (sup && e.key === "Enter") {
              e.preventDefault();
              return jumpToFootnote(sup);
            }
            const back = backSupOf(e.target);
            if (back && e.key === "Enter") {
              e.preventDefault();
              return jumpBack(useOf(itemOf(back), Number(back.getAttribute(BACK_ATTR))));
            }
            if (trip && e.target === trip.to && (e.key === "Enter" || e.key === "Backspace")) {
              e.preventDefault();
              jumpBack(trip.from);
            }
          }]
        ];
        for (const [type, fn] of listeners) doc.addEventListener(type, fn, true);
        const onMove = (e) => {
          if (e?.target instanceof win.Node && tip.contains(e.target)) return;
          if (current) hide();
          placeBackButton();
        };
        win.addEventListener("scroll", onMove, true);
        win.addEventListener("resize", onMove);
        const unsubscribe = typeof i18n.subscribe === "function" ? i18n.subscribe(relabel) : null;
        let frame = 0;
        const ownNode = (n) => tip.contains(n) || n === tip || backButton.contains(n) || n === backButton;
        const ownArrow = (r) => r.type === "characterData" && hiddenArrows.has(r.target) && !r.target.nodeValue.includes(ARROW);
        const observer = new win.MutationObserver((records) => {
          if (records.every((r) => ownNode(r.target) || ownArrow(r) || r.type === "childList" && [...r.addedNodes, ...r.removedNodes].every((n) => n.nodeType === 1 && n.hasAttribute?.(NUM_ATTR)))) return;
          if (frame) return;
          frame = win.requestAnimationFrame(() => {
            frame = 0;
            decorate();
            if (current instanceof win.Element && !current.isConnected) hide();
            placeBackButton();
          });
        });
        observer.observe(doc.body, { childList: true, subtree: true, characterData: true });
        decorate();
        return () => {
          observer.disconnect();
          if (frame) win.cancelAnimationFrame(frame);
          for (const id of [hideTimer, showTimer, markTimer]) win.clearTimeout(id);
          unsubscribe?.();
          for (const [type, fn] of listeners) doc.removeEventListener(type, fn, true);
          win.removeEventListener("scroll", onMove, true);
          win.removeEventListener("resize", onMove);
          for (const el of doc.querySelectorAll(`sup[${NUM_ATTR}]`)) el.remove();
          for (const [node, original] of hiddenArrows) {
            if (node.isConnected && !node.nodeValue.includes(ARROW)) node.nodeValue = original;
          }
          hiddenArrows.clear();
          for (const el of doc.querySelectorAll(`sup[${ATTR}],sup[${BACK_ATTR}]`)) {
            for (const a of [ATTR, BACK_ATTR, "tabindex", "role", "aria-label", "aria-expanded", "aria-describedby"]) el.removeAttribute(a);
          }
          for (const el of doc.querySelectorAll(`li[${LI_ATTR}]`)) {
            for (const a of [LI_ATTR, "tabindex", "data-fn-hot"]) el.removeAttribute(a);
          }
          for (const el of doc.querySelectorAll(`[${MARK_ATTR}]`)) el.removeAttribute(MARK_ATTR);
          tip.remove();
          backButton.remove();
          style.remove();
        };
      }
      
      // src/path-links.js
      var path_links_exports = {};
      __export(path_links_exports, {
        NS: () => NS2,
        SERVICES: () => SERVICES,
        de: () => de3,
        depsFrom: () => depsFrom,
        dictionaries: () => dictionaries3,
        en: () => en3,
        es: () => es3,
        fileAddress: () => fileAddress,
        fr: () => fr3,
        install: () => install2,
        ja: () => ja3,
        ko: () => ko3,
        pathCandidate: () => pathCandidate,
        pt: () => pt3,
        realDirectory: () => realDirectory,
        ru: () => ru3,
        zh: () => zh3
      });
      var NS2 = "path-links";
      var SERVICES = ["sidebarRight", "sessions", "remote", "remote.session", "remote.workspaceFiles"];
      var SCOPE = "[data-document-markdown]";
      var ATTR2 = "data-path-link";
      var PATH_ATTR = "data-path-link-path";
      var BTN_ATTR = "data-path-link-reveal";
      var FAIL_ATTR = "data-path-link-failed";
      var STYLE_ID2 = "local-path-links-style";
      var LIVE_ID = "local-path-links-live";
      var FOUND_TTL = 3e4;
      var MISSING_TTL = 5e3;
      var FAIL_TIME = 1600;
      var MAX_PATH = 1024;
      var en3 = {
        open: "Open this file",
        revealFinder: "Show in Finder",
        openFolderFinder: "Open folder in Finder",
        reveal: "Show in file manager",
        openFolder: "Open folder in file manager",
        failed: "Couldn't open: {path}"
      };
      var ko3 = {
        open: "본 문서 열기",
        revealFinder: "Finder에서 보기",
        openFolderFinder: "Finder에서 폴더 열기",
        reveal: "파일 관리자에서 보기",
        openFolder: "파일 관리자에서 폴더 열기",
        failed: "열 수 없어요: {path}"
      };
      var zh3 = {
        open: "打开此文件",
        revealFinder: "在访达中显示",
        openFolderFinder: "在访达中打开文件夹",
        reveal: "在文件管理器中显示",
        openFolder: "在文件管理器中打开文件夹",
        failed: "无法打开：{path}"
      };
      var ja3 = {
        open: "このファイルを開く",
        revealFinder: "Finder で表示",
        openFolderFinder: "Finder でフォルダを開く",
        reveal: "ファイルマネージャーで表示",
        openFolder: "ファイルマネージャーでフォルダを開く",
        failed: "開けませんでした: {path}"
      };
      var es3 = {
        open: "Abrir este archivo",
        revealFinder: "Mostrar en Finder",
        openFolderFinder: "Abrir carpeta en Finder",
        reveal: "Mostrar en el gestor de archivos",
        openFolder: "Abrir carpeta en el gestor de archivos",
        failed: "No se pudo abrir: {path}"
      };
      var fr3 = {
        open: "Ouvrir ce fichier",
        revealFinder: "Afficher dans le Finder",
        openFolderFinder: "Ouvrir le dossier dans le Finder",
        reveal: "Afficher dans le gestionnaire de fichiers",
        openFolder: "Ouvrir le dossier dans le gestionnaire de fichiers",
        failed: "Impossible d’ouvrir : {path}"
      };
      var de3 = {
        open: "Diese Datei öffnen",
        revealFinder: "Im Finder anzeigen",
        openFolderFinder: "Ordner im Finder öffnen",
        reveal: "Im Dateimanager anzeigen",
        openFolder: "Ordner im Dateimanager öffnen",
        failed: "Konnte nicht geöffnet werden: {path}"
      };
      var ru3 = {
        open: "Открыть этот файл",
        revealFinder: "Показать в Finder",
        openFolderFinder: "Открыть папку в Finder",
        reveal: "Показать в файловом менеджере",
        openFolder: "Открыть папку в файловом менеджере",
        failed: "Не удалось открыть: {path}"
      };
      var pt3 = {
        open: "Abrir este arquivo",
        revealFinder: "Mostrar no Finder",
        openFolderFinder: "Abrir pasta no Finder",
        reveal: "Mostrar no gerenciador de arquivos",
        openFolder: "Abrir pasta no gerenciador de arquivos",
        failed: "Não foi possível abrir: {path}"
      };
      var dictionaries3 = { en: en3, ko: ko3, zh: zh3, ja: ja3, es: es3, fr: fr3, de: de3, ru: ru3, pt: pt3 };
      var fill3 = (template, params) => template.replace(/\{(\w+)\}/g, (m, name) => params && name in params ? String(params[name]) : m);
      var fallbackT2 = (key, params) => fill3(en3[key] ?? key, params);
      var ICON = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M21 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h6"/><path d="m21 3-9 9"/><path d="M15 3h6v6"/></svg>';
      var LINK = "var(--dsw-static-deepseek-600,#4868b2)";
      var LINK_DARK = "var(--dsw-alias-link,#7aaaff)";
      var RING = "var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,Highlight))";
      var CSS2 = `
      code[${ATTR2}=file]{color:${LINK};cursor:pointer}
      body[data-ds-dark-theme] code[${ATTR2}=file]{color:${LINK_DARK}}
      code[${ATTR2}=file]:hover,code[${ATTR2}=file]:focus-visible{text-decoration:underline dotted currentColor;text-underline-offset:3px}
      code[${ATTR2}=file]:focus{outline:none}
      code[${ATTR2}]:has(+[${BTN_ATTR}]){margin-right:26px}
      code[${ATTR2}=file]:focus-visible{outline:2px solid ${RING};outline-offset:1px}
      [${BTN_ATTR}]{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;width:24px;height:24px;margin:0 0 0 -24px;padding:0;border:0;border-radius:6px;background:transparent;color:var(--dsw-alias-label-secondary,currentColor);font:inherit;line-height:1;vertical-align:middle;cursor:pointer;user-select:none;-webkit-user-select:none}
      [${BTN_ATTR}]:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.16));color:${LINK}}
      body[data-ds-dark-theme] [${BTN_ATTR}]:hover{color:${LINK_DARK}}
      [${BTN_ATTR}]:focus{outline:none}
      [${BTN_ATTR}]:focus-visible{outline:2px solid ${RING};outline-offset:1px}
      [${BTN_ATTR}] svg{display:block;flex:none;width:14px;height:14px;pointer-events:none}
      [${FAIL_ATTR}]{color:var(--dsw-alias-state-error-primary,#ec1313)!important}
      #${LIVE_ID}{position:fixed;width:1px;height:1px;margin:-1px;padding:0;border:0;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap}
      `;
      function pathCandidate(text) {
        if (typeof text !== "string") return null;
        const value = text.trim();
        if (value.length < 4 || value.length > MAX_PATH) return null;
        if (!value.startsWith("/") || value.startsWith("//")) return null;
        if (/[\n\r\t<>*?|"`\u0000]/.test(value)) return null;
        const path = value.length > 1 ? value.replace(/\/+$/, "") : value;
        const segments = path.split("/").slice(1);
        if (segments.length < 2 || segments.some((s) => s === "" || s === "." || s === "..")) return null;
        return path;
      }
      var encodeSegment = (segment) => encodeURIComponent(segment).replace(/%3A/gi, ":");
      function fileAddress(sessionId, cwd, path) {
        const root = typeof cwd === "string" ? cwd.replace(/\/+$/, "") : "";
        let rel = path;
        if (root !== "" && path === root) rel = "";
        else if (root !== "" && path.startsWith(root + "/")) rel = path.slice(root.length + 1);
        return "dsh-resource://file/session/" + encodeSegment(sessionId) + "/" + rel.split("/").map(encodeSegment).join("/");
      }
      function realDirectory(dir, files) {
        for (const [written, real] of files) {
          if (!written.startsWith(dir + "/")) continue;
          const rest = written.slice(dir.length);
          if (real.endsWith(rest) && real.length > rest.length) return real.slice(0, real.length - rest.length);
        }
        return dir;
      }
      function install2(win, deps) {
        const doc = win.document;
        if (!doc || !doc.head || !doc.body) return () => {
        };
        const t = typeof deps.t === "function" ? deps.t : fallbackT2;
        const now = typeof deps.now === "function" ? deps.now : () => Date.now();
        const isMac = /Mac/i.test(win.navigator?.platform || win.navigator?.userAgent || "");
        const lifetime = new win.AbortController();
        const style = doc.createElement("style");
        style.id = STYLE_ID2;
        style.textContent = CSS2;
        doc.head.append(style);
        const live = doc.createElement("div");
        live.id = LIVE_ID;
        live.setAttribute("aria-live", "polite");
        live.setAttribute("role", "status");
        doc.body.append(live);
        const cache = /* @__PURE__ */ new Map();
        const MAX_CACHE = 500;
        const setCache = (k, v) => {
          if (cache.has(k)) cache.delete(k);
          else if (cache.size >= MAX_CACHE) cache.delete(cache.keys().next().value);
          cache.set(k, v);
        };
        const key = (sid, path) => sid + "\0" + path;
        function lookup(sid, path) {
          const k = key(sid, path);
          const hit = cache.get(k);
          if (hit && (hit.pending || now() - hit.at < (hit.value.kind === "none" ? MISSING_TTL : FOUND_TTL))) return hit;
          const entry = hit?.value ? { pending: true, value: hit.value } : { pending: true };
          setCache(k, entry);
          Promise.resolve().then(() => deps.stat(sid, path, lifetime.signal)).catch(() => ({ kind: "none" })).then((value) => {
            if (lifetime.signal.aborted) return;
            const kind = value && (value.kind === "file" || value.kind === "dir") ? value.kind : "none";
            const absolutePath = kind === "file" && typeof value.absolutePath === "string" && value.absolutePath ? value.absolutePath : void 0;
            setCache(k, { at: now(), value: absolutePath ? { kind, absolutePath } : { kind } });
            schedule();
          });
          return entry;
        }
        const knownFiles = (sid) => {
          const out = [];
          for (const [k, entry] of cache) {
            if (!k.startsWith(sid + "\0") || entry.value?.kind !== "file" || !entry.value.absolutePath) continue;
            out.push([k.slice(sid.length + 1), entry.value.absolutePath]);
          }
          return out;
        };
        let revealable = false;
        if (typeof deps.reveal === "function") {
          Promise.resolve().then(() => typeof deps.canReveal === "function" ? deps.canReveal() : true).catch(() => false).then((ok) => {
            if (lifetime.signal.aborted) return;
            revealable = ok === true;
            schedule();
          });
        }
        const label = (kind) => t(kind === "dir" ? isMac ? "openFolderFinder" : "openFolder" : isMac ? "revealFinder" : "reveal");
        const isOwnButton = (n) => n && n.nodeType === 1 && n.hasAttribute(BTN_ATTR);
        const isDecorated = (n) => n && n.nodeType === 1 && n.tagName === "CODE" && n.hasAttribute(ATTR2);
        function makeButton(code, kind) {
          const btn = doc.createElement("button");
          btn.type = "button";
          btn.setAttribute(BTN_ATTR, kind);
          btn.innerHTML = ICON;
          relabelButton(btn, kind);
          code.after(btn);
          return btn;
        }
        function relabelButton(btn, kind) {
          const text = label(kind);
          btn.setAttribute("aria-label", text);
          btn.title = text;
        }
        function undecorate(code) {
          for (const a of [ATTR2, PATH_ATTR, FAIL_ATTR, "role", "tabindex", "title"]) code.removeAttribute(a);
          if (isOwnButton(code.nextSibling)) code.nextSibling.remove();
        }
        function decorateOne(code, sid) {
          const prev = code.getAttribute(PATH_ATTR);
          const path = code.closest("pre,a,button") ? null : pathCandidate(code.textContent);
          if (!path || !sid) {
            if (prev !== null) undecorate(code);
            return;
          }
          if (prev !== null && prev !== path) undecorate(code);
          const entry = lookup(sid, path);
          if (!entry.value) return;
          const kind = entry.value.kind;
          if (kind === "none") {
            if (code.hasAttribute(ATTR2)) undecorate(code);
            return;
          }
          if (code.getAttribute(ATTR2) !== kind) {
            undecorate(code);
            code.setAttribute(ATTR2, kind);
            if (kind === "file") {
              code.setAttribute("role", "link");
              code.setAttribute("tabindex", "0");
              code.title = t("open");
            }
          }
          code.setAttribute(PATH_ATTR, path);
          const next = code.nextSibling;
          if (revealable) {
            if (!isOwnButton(next)) makeButton(code, kind);
            else if (next.getAttribute(BTN_ATTR) !== kind) {
              next.setAttribute(BTN_ATTR, kind);
              relabelButton(next, kind);
            }
          } else if (isOwnButton(next)) next.remove();
        }
        function decorate() {
          const sid = deps.sessionId();
          for (const code of doc.querySelectorAll(`${SCOPE} code`)) decorateOne(code, sid);
          for (const btn of doc.querySelectorAll(`[${BTN_ATTR}]`)) {
            if (!isDecorated(btn.previousSibling)) btn.remove();
          }
          for (const code of doc.querySelectorAll(`code[${ATTR2}]`)) {
            if (!code.closest(SCOPE)) undecorate(code);
          }
        }
        let frame = 0;
        function schedule() {
          if (frame || lifetime.signal.aborted) return;
          frame = win.requestAnimationFrame(() => {
            frame = 0;
            decorate();
          });
        }
        let failTimer = 0;
        let liveTimer = 0;
        function fail(el, path) {
          win.clearTimeout(failTimer);
          win.clearTimeout(liveTimer);
          for (const other of doc.querySelectorAll(`[${FAIL_ATTR}]`)) other.removeAttribute(FAIL_ATTR);
          el.setAttribute(FAIL_ATTR, "");
          live.textContent = "";
          liveTimer = win.setTimeout(() => {
            live.textContent = t("failed", { path });
          }, 30);
          failTimer = win.setTimeout(() => el.removeAttribute(FAIL_ATTR), FAIL_TIME);
        }
        function openFile(code) {
          const path = code.getAttribute(PATH_ATTR);
          const sid = deps.sessionId();
          if (!path || !sid) return fail(code, path || "");
          Promise.resolve().then(() => deps.open(fileAddress(sid, deps.cwd(sid), path))).catch(() => fail(code, path));
        }
        function reveal(btn) {
          const code = btn.previousSibling;
          if (!isDecorated(code) || typeof deps.reveal !== "function") return;
          const path = code.getAttribute(PATH_ATTR);
          const sid = deps.sessionId();
          const kind = code.getAttribute(ATTR2);
          const hit = sid ? cache.get(key(sid, path)) : void 0;
          let target = path;
          let action = "reveal";
          if (kind === "file") {
            target = hit?.value?.absolutePath || path;
          } else {
            target = sid ? realDirectory(path, knownFiles(sid)) : path;
            if (!/\.[A-Za-z0-9]+$/.test(target.slice(target.lastIndexOf("/") + 1))) action = "open";
          }
          Promise.resolve().then(() => deps.reveal(target, action)).catch(() => false).then((ok) => {
            if (ok !== true) fail(btn, path);
          });
        }
        const selectionInside = (el) => {
          const sel = win.getSelection?.();
          return !!(sel && !sel.isCollapsed && sel.toString().trim() && el.contains(sel.anchorNode));
        };
        const linkOf = (target) => {
          const code = target?.closest?.(`code[${ATTR2}=file]`);
          return code && code.closest(SCOPE) ? code : null;
        };
        const buttonOf = (target) => target?.closest?.(`[${BTN_ATTR}]`) || null;
        const listeners = [
          ["click", (e) => {
            if (e.button !== 0) return;
            const btn = buttonOf(e.target);
            if (btn) {
              e.preventDefault();
              e.stopPropagation();
              return reveal(btn);
            }
            const code = linkOf(e.target);
            if (!code || selectionInside(code)) return;
            e.preventDefault();
            openFile(code);
          }],
          ["keydown", (e) => {
            if (e.key !== "Enter" || e.isComposing) return;
            const code = linkOf(e.target);
            if (!code || e.target !== code) return;
            e.preventDefault();
            openFile(code);
          }]
        ];
        for (const [type, fn] of listeners) doc.addEventListener(type, fn);
        function relabel() {
          for (const code of doc.querySelectorAll(`code[${ATTR2}=file]`)) code.title = t("open");
          for (const btn of doc.querySelectorAll(`[${BTN_ATTR}]`)) relabelButton(btn, btn.getAttribute(BTN_ATTR));
        }
        const unsubscribe = typeof deps.subscribe === "function" ? deps.subscribe(relabel) : null;
        const ownMutation = (r) => r.target === live || live.contains(r.target) || r.type === "childList" && [...r.addedNodes, ...r.removedNodes].every(isOwnButton);
        const observer = new win.MutationObserver((records) => {
          if (records.every(ownMutation)) return;
          schedule();
        });
        observer.observe(doc.body, { childList: true, subtree: true, characterData: true });
        decorate();
        return () => {
          lifetime.abort();
          observer.disconnect();
          if (frame) win.cancelAnimationFrame(frame);
          win.clearTimeout(failTimer);
          win.clearTimeout(liveTimer);
          unsubscribe?.();
          for (const [type, fn] of listeners) doc.removeEventListener(type, fn);
          for (const btn of doc.querySelectorAll(`[${BTN_ATTR}]`)) btn.remove();
          for (const code of doc.querySelectorAll(`code[${ATTR2}],code[${PATH_ATTR}]`)) undecorate(code);
          live.remove();
          style.remove();
        };
      }
      function depsFrom(scope, i18n) {
        return {
          ...i18n,
          sessionId: () => scope.sidebarRight?.mounted?.getSnapshot?.() ?? void 0,
          cwd: (sid) => scope.sessions?.list?.getSnapshot?.()?.byId?.[sid]?.cwd,
          async stat(sid, path, signal) {
            const result = await scope.remote.workspaceFiles.stat(sid, path, signal);
            if (result?.ok) return { kind: "file", absolutePath: result.value?.absolutePath };
            const error = result?.error;
            if (error?.code === "workspace-file/not-regular-file" && error.details?.kind === "directory") return { kind: "dir" };
            return { kind: "none" };
          },
          open: (address) => scope.sidebarRight.openResource(address, { destination: "sidebar", revealIfOpened: true }),
          async reveal(path, action) {
            const result = await scope.remote.session.openWorkspacePath(action === "reveal" ? { path, action } : { path });
            return result?.ok === true;
          },
          async canReveal() {
            const result = await scope.remote.session.canOpenWorkspacePath();
            return result?.ok === true && result.value === true;
          }
        };
      }
      
      // src/doc-export.js
      var doc_export_exports = {};
      __export(doc_export_exports, {
        BAR_ATTR: () => BAR_ATTR,
        GROUP_ATTR: () => GROUP_ATTR,
        LIVE_ID: () => LIVE_ID2,
        NS: () => NS3,
        STYLE_ID: () => STYLE_ID3,
        copyText: () => copyText,
        de: () => de4,
        dictionaries: () => dictionaries4,
        domToMarkdown: () => domToMarkdown,
        downloadData: () => downloadData,
        downloadText: () => downloadText,
        en: () => en4,
        es: () => es4,
        filenameFromDocument: () => filenameFromDocument,
        findDocumentContainers: () => findDocumentContainers,
        fr: () => fr4,
        install: () => install3,
        ja: () => ja4,
        ko: () => ko4,
        pt: () => pt4,
        ru: () => ru4,
        zh: () => zh4
      });
      var NS3 = "dsh-doc-export";
      var BAR_ATTR = "data-dsh-doc-export-bar";
      var GROUP_ATTR = "data-dsh-doc-export-group";
      var STYLE_ID3 = "dsh-doc-export-style";
      var LIVE_ID2 = "dsh-doc-export-live";
      var EXPLICIT_SCOPE = '[data-document-markdown], [data-markdown-variant="document"], [data-plan-markdown], [data-plan-document], [data-plan-preview]';
      var MARKDOWN_ANY = "[data-markdown-variant], .ds-markdown, .markdown-body";
      var PANE_SCOPE = '[role="tabpanel"], aside, [data-sidebar], [data-sidebar-right], [data-panel]';
      var EXCLUDE_ANCESTOR = "[data-plugin], .dshmdc, .dpv-root, .dpv-panel, #local-footnote-hover-tip, [data-message-id], [data-turn-id], [data-conversation-message], .chat-message";
      var NON_DOC_DESCENDANT = 'textarea, [contenteditable="true"], [role="switch"], .cm-editor, .monaco-editor, .xterm';
      var FILE_PREVIEW = "[data-textpreview-body]";
      var MD_BLOCK_TAGS = /* @__PURE__ */ new Set(["P", "H1", "H2", "H3", "H4", "H5", "H6", "UL", "OL", "TABLE", "PRE", "BLOCKQUOTE"]);
      var FEEDBACK_MS = 1800;
      var ko4 = {
        copy: "전체 복사",
        copied: "복사됨",
        copyFailed: "복사 실패",
        copyLabel: "마크다운 문서 전체 복사",
        copyTitle: "문서 전체를 마크다운으로 복사해요",
        copiedStatus: "문서 전체를 마크다운으로 복사했어요.",
        copyFailedStatus: "문서를 복사하지 못했어요.",
        download: "다운로드",
        downloaded: "저장됨",
        downloadFailed: "저장 실패",
        downloadLabel: "마크다운 파일 다운로드",
        downloadTitle: ".md 파일로 저장해요",
        downloadedStatus: "{name} 파일을 저장했어요.",
        downloadFailedStatus: "문서를 저장하지 못했어요."
      };
      var en4 = {
        copy: "Copy all",
        copied: "Copied",
        copyFailed: "Failed",
        copyLabel: "Copy full markdown document",
        copyTitle: "Copy the full document as Markdown",
        copiedStatus: "Copied full markdown document.",
        copyFailedStatus: "Could not copy document.",
        download: "Download",
        downloaded: "Saved",
        downloadFailed: "Failed",
        downloadLabel: "Download markdown file",
        downloadTitle: "Save as .md file",
        downloadedStatus: "Saved {name}.",
        downloadFailedStatus: "Could not save document."
      };
      var zh4 = {
        copy: "全部复制",
        copied: "已复制",
        copyFailed: "复制失败",
        copyLabel: "复制完整 Markdown 文档",
        copyTitle: "以 Markdown 格式复制整篇文档",
        copiedStatus: "已将整篇文档复制为 Markdown。",
        copyFailedStatus: "未能复制文档。",
        download: "下载",
        downloaded: "已保存",
        downloadFailed: "保存失败",
        downloadLabel: "下载 Markdown 文件",
        downloadTitle: "保存为 .md 文件",
        downloadedStatus: "已保存 {name}。",
        downloadFailedStatus: "未能保存文档。"
      };
      var ja4 = {
        copy: "すべてコピー",
        copied: "コピー済み",
        copyFailed: "コピー失敗",
        copyLabel: "Markdown ドキュメントをすべてコピー",
        copyTitle: "ドキュメント全体を Markdown としてコピーします",
        copiedStatus: "ドキュメント全体を Markdown としてコピーしました。",
        copyFailedStatus: "ドキュメントをコピーできませんでした。",
        download: "ダウンロード",
        downloaded: "保存済み",
        downloadFailed: "保存失敗",
        downloadLabel: "Markdown ファイルをダウンロード",
        downloadTitle: ".md ファイルとして保存します",
        downloadedStatus: "{name} を保存しました。",
        downloadFailedStatus: "ドキュメントを保存できませんでした。"
      };
      var es4 = {
        copy: "Copiar todo",
        copied: "Copiado",
        copyFailed: "Error",
        copyLabel: "Copiar el documento Markdown completo",
        copyTitle: "Copiar todo el documento en Markdown",
        copiedStatus: "Documento Markdown completo copiado.",
        copyFailedStatus: "No se pudo copiar el documento.",
        download: "Descargar",
        downloaded: "Guardado",
        downloadFailed: "Error",
        downloadLabel: "Descargar archivo Markdown",
        downloadTitle: "Guardar como archivo .md",
        downloadedStatus: "Se guardó {name}.",
        downloadFailedStatus: "No se pudo guardar el documento."
      };
      var fr4 = {
        copy: "Tout copier",
        copied: "Copié",
        copyFailed: "Échec",
        copyLabel: "Copier tout le document Markdown",
        copyTitle: "Copier l’intégralité du document en Markdown",
        copiedStatus: "Document Markdown complet copié.",
        copyFailedStatus: "Impossible de copier le document.",
        download: "Télécharger",
        downloaded: "Enregistré",
        downloadFailed: "Échec",
        downloadLabel: "Télécharger le fichier Markdown",
        downloadTitle: "Enregistrer en fichier .md",
        downloadedStatus: "{name} enregistré.",
        downloadFailedStatus: "Impossible d’enregistrer le document."
      };
      var de4 = {
        copy: "Alles kopieren",
        copied: "Kopiert",
        copyFailed: "Fehlgeschlagen",
        copyLabel: "Gesamtes Markdown-Dokument kopieren",
        copyTitle: "Gesamtes Dokument als Markdown kopieren",
        copiedStatus: "Gesamtes Markdown-Dokument kopiert.",
        copyFailedStatus: "Dokument konnte nicht kopiert werden.",
        download: "Herunterladen",
        downloaded: "Gespeichert",
        downloadFailed: "Fehlgeschlagen",
        downloadLabel: "Markdown-Datei herunterladen",
        downloadTitle: "Als .md-Datei speichern",
        downloadedStatus: "{name} gespeichert.",
        downloadFailedStatus: "Dokument konnte nicht gespeichert werden."
      };
      var ru4 = {
        copy: "Копировать всё",
        copied: "Скопировано",
        copyFailed: "Ошибка",
        copyLabel: "Копировать весь документ Markdown",
        copyTitle: "Скопировать весь документ как Markdown",
        copiedStatus: "Весь документ скопирован как Markdown.",
        copyFailedStatus: "Не удалось скопировать документ.",
        download: "Скачать",
        downloaded: "Сохранено",
        downloadFailed: "Ошибка",
        downloadLabel: "Скачать файл Markdown",
        downloadTitle: "Сохранить как файл .md",
        downloadedStatus: "Файл {name} сохранён.",
        downloadFailedStatus: "Не удалось сохранить документ."
      };
      var pt4 = {
        copy: "Copiar tudo",
        copied: "Copiado",
        copyFailed: "Falhou",
        copyLabel: "Copiar todo o documento Markdown",
        copyTitle: "Copiar o documento inteiro como Markdown",
        copiedStatus: "Documento Markdown completo copiado.",
        copyFailedStatus: "Não foi possível copiar o documento.",
        download: "Baixar",
        downloaded: "Salvo",
        downloadFailed: "Falhou",
        downloadLabel: "Baixar arquivo Markdown",
        downloadTitle: "Salvar como arquivo .md",
        downloadedStatus: "{name} salvo.",
        downloadFailedStatus: "Não foi possível salvar o documento."
      };
      var dictionaries4 = { en: en4, ko: ko4, zh: zh4, ja: ja4, es: es4, fr: fr4, de: de4, ru: ru4, pt: pt4 };
      var fill4 = (template, params) => String(template).replace(/\{(\w+)\}/g, (m, k) => params && k in params ? String(params[k]) : m);
      function createFallbackT2(doc) {
        const lang = String(doc?.documentElement?.lang || "ko").trim().toLowerCase().split(/[-_]/)[0];
        const dict = dictionaries4[lang] ?? en4;
        return (key, params) => fill4(dict[key] ?? en4[key] ?? key, params);
      }
      function wrapT2(rawT, doc) {
        const fallback = createFallbackT2(doc);
        return (key, params) => {
          let value;
          try {
            value = typeof rawT === "function" ? rawT(key, params) : void 0;
          } catch {
            value = void 0;
          }
          if (typeof value === "string" && value !== "" && value !== key && !value.endsWith(`.${key}`)) return fill4(value, params);
          return fallback(key, params);
        };
      }
      var ICON_COPY = '<svg class="dshde-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>';
      var ICON_DOWNLOAD = '<svg class="dshde-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 15V3"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/></svg>';
      var ICON_CHECK = '<svg class="dshde-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M20 6 9 17l-5-5"/></svg>';
      var CSS3 = `
      [${BAR_ATTR}]{display:flex;justify-content:flex-end;align-items:center;margin:0 0 12px;padding:0;font-family:var(--dsw-font-family,-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Segoe UI",sans-serif);word-break:keep-all}
      [${GROUP_ATTR}]{display:inline-flex;align-items:center;gap:4px;padding:3px;border-radius:10px;background:var(--dsw-alias-bg-layer-2,rgba(15,23,42,.035));border:1px solid var(--dsw-alias-border-l2,rgba(15,23,42,.1))}
      body[data-ds-dark-theme] [${GROUP_ATTR}],:root[data-theme="dark"] [${GROUP_ATTR}]{background:var(--dsw-alias-bg-layer-2,rgba(255,255,255,.05));border-color:var(--dsw-alias-border-l2,rgba(255,255,255,.12))}
      [${BAR_ATTR}] .dshde-btn{flex:none;display:inline-flex;align-items:center;justify-content:center;gap:5px;box-sizing:border-box;min-height:28px;padding:0 10px;margin:0;border:0;border-radius:7px;background:transparent;color:var(--dsw-alias-label-secondary,#5a6270);font:inherit;font-size:12.5px;font-weight:500;line-height:1;white-space:nowrap;cursor:pointer;user-select:none;-webkit-user-select:none}
      body[data-ds-dark-theme] [${BAR_ATTR}] .dshde-btn,:root[data-theme="dark"] [${BAR_ATTR}] .dshde-btn{color:var(--dsw-alias-label-secondary,#b4b8c0)}
      @media (hover:hover){
        [${BAR_ATTR}] .dshde-btn:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(38,49,72,.08));color:var(--dsw-alias-label-primary,#1f2329)}
        body[data-ds-dark-theme] [${BAR_ATTR}] .dshde-btn:hover,:root[data-theme="dark"] [${BAR_ATTR}] .dshde-btn:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(255,255,255,.1));color:var(--dsw-alias-label-primary,#eef1f4)}
      }
      [${BAR_ATTR}] .dshde-btn[data-state="done"]{color:var(--dsw-alias-state-business-primary,#3d7be0)}
      body[data-ds-dark-theme] [${BAR_ATTR}] .dshde-btn[data-state="done"],:root[data-theme="dark"] [${BAR_ATTR}] .dshde-btn[data-state="done"]{color:var(--dsw-alias-state-business-primary,#7aaaff)}
      [${BAR_ATTR}] .dshde-btn[data-state="error"]{color:var(--dsw-alias-state-error-primary,#c9372c)}
      [${BAR_ATTR}] .dshde-btn:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3d7be0));outline-offset:1px}
      [${BAR_ATTR}] .dshde-icon{display:block;flex:none;width:14px;height:14px;pointer-events:none}
      #${LIVE_ID2}{position:fixed;width:1px;height:1px;margin:-1px;padding:0;border:0;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap}
      @media (pointer:coarse){
        [${BAR_ATTR}] .dshde-btn{min-height:44px;padding:0 12px}
      }
      `;
      var SKIP_SELECTOR = `[${BAR_ATTR}], [data-path-link-reveal], [data-fn-backnum], [data-fn-backref], [data-footnote-backref]`;
      function shouldSkipElement(el) {
        if (!el || el.nodeType !== 1) return true;
        const tag = el.tagName;
        if (tag === "STYLE" || tag === "SCRIPT" || tag === "TEMPLATE" || tag === "NOSCRIPT" || tag === "BUTTON") return true;
        if (typeof el.matches === "function" && el.matches(SKIP_SELECTOR)) return true;
        if (el.getAttribute?.("aria-hidden") === "true" && tag !== "SPAN") return true;
        return false;
      }
      function escapeInlineCode(text) {
        const value = String(text ?? "");
        const ticks = value.match(/`+/g);
        const max = ticks ? Math.max(...ticks.map((t) => t.length)) : 0;
        const fence = "`".repeat(max + 1);
        const padded = value.startsWith("`") || value.endsWith("`") ? ` ${value} ` : value;
        return `${fence}${padded}${fence}`;
      }
      function codeLangOf(pre, code) {
        const cls = `${code?.className ?? ""} ${pre?.className ?? ""}`;
        const m = /(?:^|\s)(?:language|lang)-([A-Za-z0-9_+-]+)/.exec(cls);
        if (m) return m[1];
        return code?.getAttribute?.("data-lang") || pre?.getAttribute?.("data-lang") || "";
      }
      function serializeInline(node) {
        if (!node) return "";
        if (node.nodeType === 3) {
          return String(node.nodeValue ?? "").replace(/\r\n?/g, "\n");
        }
        if (node.nodeType !== 1 || shouldSkipElement(node)) return "";
        const tag = node.tagName;
        if (tag === "BR") return "\n";
        if (tag === "IMG") {
          const alt = node.getAttribute?.("alt") || "";
          const src = node.getAttribute?.("src") || "";
          return src ? `![${alt}](${src})` : alt;
        }
        if (tag === "CODE") {
          return escapeInlineCode(node.textContent ?? "");
        }
        if (tag === "INPUT" && node.getAttribute?.("type") === "checkbox") {
          return "";
        }
        const inner = Array.from(node.childNodes ?? []).map(serializeInline).join("");
        if (tag === "STRONG" || tag === "B") return inner.trim() ? `**${inner}**` : inner;
        if (tag === "EM" || tag === "I") return inner.trim() ? `*${inner}*` : inner;
        if (tag === "DEL" || tag === "S") return inner.trim() ? `~~${inner}~~` : inner;
        if (tag === "A") {
          const href = node.getAttribute?.("href") || "";
          if (!href || href.startsWith("#")) return inner;
          return `[${inner || href}](${href})`;
        }
        if (tag === "SUP") {
          const num = inner.trim();
          if (/^\d{1,3}$/.test(num) && (node.hasAttribute?.("data-fn-hover") || node.querySelector?.('a[href^="#"]'))) {
            return `[^${num}]`;
          }
          return inner;
        }
        return inner;
      }
      function cleanInline(text) {
        return String(text ?? "").replace(/[ \t]+\n/g, "\n").replace(/\n[ \t]+/g, "\n").replace(/[ \t]{2,}/g, " ").trim();
      }
      function serializeTable(table) {
        const rows = Array.from(table.querySelectorAll?.("tr") ?? []);
        if (rows.length === 0) return "";
        const matrix = rows.map(
          (tr) => Array.from(tr.children ?? []).filter((cell) => cell.tagName === "TH" || cell.tagName === "TD").map((cell) => cleanInline(Array.from(cell.childNodes ?? []).map(serializeInline).join("")).replace(/\|/g, "\\|").replace(/\n+/g, "<br>"))
        ).filter((row) => row.length > 0);
        if (matrix.length === 0) return "";
        const cols = Math.max(...matrix.map((r) => r.length));
        const pad = (row) => Array.from({ length: cols }, (_, i) => row[i] ?? "");
        const head = pad(matrix[0]);
        const sep = Array.from({ length: cols }, () => "---");
        const body = matrix.slice(1).map(pad);
        return [
          `| ${head.join(" | ")} |`,
          `| ${sep.join(" | ")} |`,
          ...body.map((row) => `| ${row.join(" | ")} |`)
        ].join("\n");
      }
      function serializeList(listEl, depth = 0) {
        const ordered = listEl.tagName === "OL";
        const start = ordered ? Math.max(1, Number(listEl.getAttribute?.("start")) || 1) : 1;
        const items = Array.from(listEl.children ?? []).filter((c) => c.tagName === "LI");
        const indent = "  ".repeat(depth);
        const out = [];
        items.forEach((li, index) => {
          const checkbox = li.querySelector?.(':scope > input[type="checkbox"], :scope > p > input[type="checkbox"]');
          const checked = checkbox ? checkbox.checked || checkbox.hasAttribute?.("checked") : null;
          const marker = ordered ? `${start + index}. ` : checked === null ? "- " : checked ? "- [x] " : "- [ ] ";
          const inlineParts = [];
          const nestedParts = [];
          for (const child of Array.from(li.childNodes ?? [])) {
            if (child.nodeType === 1 && (child.tagName === "UL" || child.tagName === "OL")) {
              const sub = serializeList(child, depth + 1);
              if (sub) nestedParts.push(sub);
            } else if (child.nodeType === 1 && child.tagName === "P") {
              const t = cleanInline(Array.from(child.childNodes ?? []).map(serializeInline).join(""));
              if (t) inlineParts.push(t);
            } else if (child.nodeType === 1 && (child.tagName === "PRE" || child.tagName === "BLOCKQUOTE" || child.tagName === "TABLE")) {
              const blk = serializeBlock(child, depth + 1);
              if (blk) nestedParts.push(blk.split("\n").map((l) => `${indent}  ${l}`).join("\n"));
            } else {
              const t = serializeInline(child);
              if (t) inlineParts.push(t);
            }
          }
          const line = cleanInline(inlineParts.join(""));
          out.push(`${indent}${marker}${line}`.trimEnd());
          for (const sub of nestedParts) out.push(sub);
        });
        return out.join("\n");
      }
      function serializeFootnotes(section) {
        const ol = Array.from(section.children ?? []).find((c) => c.tagName === "OL");
        if (!ol) return "";
        const items = Array.from(ol.children ?? []).filter((c) => c.tagName === "LI");
        return items.map((li, i) => {
          const text = cleanInline(Array.from(li.childNodes ?? []).map(serializeInline).join("")).replace(/\s*↩+\s*$/g, "").trim();
          return `[^${i + 1}]: ${text}`;
        }).filter(Boolean).join("\n");
      }
      function serializeBlock(node, depth = 0) {
        if (!node) return "";
        if (node.nodeType === 3) {
          return cleanInline(node.nodeValue);
        }
        if (node.nodeType !== 1 || shouldSkipElement(node)) return "";
        const tag = node.tagName;
        if (/^H[1-6]$/.test(tag)) {
          const level = Number(tag[1]);
          const text = cleanInline(Array.from(node.childNodes ?? []).map(serializeInline).join(""));
          return text ? `${"#".repeat(level)} ${text}` : "";
        }
        if (tag === "P") {
          return cleanInline(Array.from(node.childNodes ?? []).map(serializeInline).join(""));
        }
        if (tag === "HR") return "---";
        if (tag === "PRE") {
          const code = node.querySelector?.("code");
          const raw = String((code ? code.textContent : node.textContent) ?? "").replace(/\r\n?/g, "\n").replace(/\n$/, "");
          const lang = codeLangOf(node, code);
          const fences = raw.match(/`{3,}/g);
          const fence = "`".repeat(fences ? Math.max(...fences.map((f) => f.length)) + 1 : 3);
          return `${fence}${lang}
      ${raw}
      ${fence}`;
        }
        if (tag === "UL" || tag === "OL") {
          return serializeList(node, depth);
        }
        if (tag === "BLOCKQUOTE") {
          const inner = serializeChildren(node, depth);
          if (!inner) return "";
          return inner.split("\n").map((line) => line ? `> ${line}` : ">").join("\n");
        }
        if (tag === "TABLE") {
          return serializeTable(node);
        }
        if (tag === "SECTION" && node.hasAttribute?.("data-footnotes")) {
          return serializeFootnotes(node);
        }
        return serializeChildren(node, depth);
      }
      function serializeChildren(container, depth = 0) {
        const parts = [];
        for (const child of Array.from(container.childNodes ?? [])) {
          const block = serializeBlock(child, depth);
          if (block) parts.push(block);
        }
        return parts.join("\n\n");
      }
      function domToMarkdown(root) {
        if (!root) return "";
        const content = root.querySelector?.("[data-markdown-variant]") || root;
        return serializeChildren(content, 0).replace(/\n{3,}/g, "\n\n").trim();
      }
      function isHiddenElement(el) {
        if (!el || el.nodeType !== 1) return true;
        if (el.hidden || el.getAttribute?.("aria-hidden") === "true") return true;
        if (el.style?.display === "none" || el.style?.visibility === "hidden") return true;
        return false;
      }
      function isVisibleInTree(el) {
        for (let cur = el; cur && cur.nodeType === 1; cur = cur.parentElement) {
          if (isHiddenElement(cur)) return false;
        }
        return true;
      }
      function isMarkdownDocContainer(container, doc) {
        if (!container || container === doc.body || container === doc.documentElement) return false;
        if (container.closest?.(EXCLUDE_ANCESTOR)) return false;
        if (container.querySelector?.(NON_DOC_DESCENDANT)) return false;
        const kids = Array.from(container.children ?? []).filter((c) => !c.hasAttribute?.(BAR_ATTR));
        const blockCount = kids.filter((c) => MD_BLOCK_TAGS.has(c.tagName)).length;
        const hasHeading = kids.some((c) => c.tagName === "H1" || c.tagName === "H2");
        return hasHeading && blockCount >= 2;
      }
      function findDocumentContainers(doc) {
        if (!doc || typeof doc.querySelectorAll !== "function") return [];
        const picked = [];
        const add = (el) => {
          if (!el || el === doc.body || el === doc.documentElement) return;
          if (el.closest?.(EXCLUDE_ANCESTOR)) return;
          if (el.closest?.(FILE_PREVIEW)) return;
          if (!isVisibleInTree(el)) return;
          if (picked.some((p) => p === el || p.contains?.(el) || el.contains?.(p))) return;
          picked.push(el);
        };
        for (const el of Array.from(doc.querySelectorAll(EXPLICIT_SCOPE))) {
          if (el.parentElement?.closest?.(EXPLICIT_SCOPE)) continue;
          add(el);
        }
        const hasComposer = !!doc.querySelector?.('textarea, [contenteditable="true"]');
        for (const el of Array.from(doc.querySelectorAll(MARKDOWN_ANY))) {
          if (el.closest?.(EXCLUDE_ANCESTOR)) continue;
          const pane = el.closest?.(PANE_SCOPE);
          if (pane) {
            if (pane.querySelector?.(NON_DOC_DESCENDANT)) continue;
            add(el);
          } else if (!hasComposer && isMarkdownDocContainer(el, doc)) {
            add(el);
          }
        }
        const panes = Array.from(doc.querySelectorAll(PANE_SCOPE));
        const roots = panes.length > 0 ? panes : !hasComposer && doc.body ? [doc.body] : [];
        for (const pane of roots) {
          if (!isVisibleInTree(pane)) continue;
          if (pane.closest?.(EXCLUDE_ANCESTOR)) continue;
          if (pane.querySelector?.(NON_DOC_DESCENDANT)) continue;
          if (picked.some((p) => pane.contains?.(p) || p.contains?.(pane))) continue;
          const heading = pane.querySelector?.("h1, h2");
          const host = heading?.parentElement;
          if (host && isMarkdownDocContainer(host, doc)) {
            add(host);
          }
        }
        return picked;
      }
      function filenameFromDocument(root, fallback = "plan") {
        const heading = root?.querySelector?.("h1, h2, h3, h4, h5, h6");
        const raw = String(heading?.textContent ?? "").trim();
        const cleaned = raw.replace(/[`*_~[\]()]/g, "").replace(/[\\/:*?"<>|\u0000-\u001f]+/g, " ").replace(/\s+/g, "-").replace(/-+/g, "-").replace(/^[-.]+|[-.]+$/g, "").slice(0, 60).replace(/^[-.]+|[-.]+$/g, "");
        return `${cleaned || fallback}.md`;
      }
      async function copyText(text, win = typeof window !== "undefined" ? window : void 0) {
        const value = String(text ?? "");
        const nav = win?.navigator;
        if (nav?.clipboard && typeof nav.clipboard.writeText === "function") {
          try {
            await nav.clipboard.writeText(value);
            return true;
          } catch {
          }
        }
        const doc = win?.document;
        if (!doc || typeof doc.createElement !== "function" || typeof doc.execCommand !== "function" || !doc.body) {
          return false;
        }
        const area = doc.createElement("textarea");
        area.value = value;
        area.setAttribute?.("readonly", "");
        if (area.style) {
          area.style.position = "fixed";
          area.style.top = "-9999px";
          area.style.opacity = "0";
        }
        doc.body.appendChild(area);
        try {
          area.focus?.();
          area.select?.();
          return doc.execCommand("copy") === true;
        } catch {
          return false;
        } finally {
          area.remove?.();
        }
      }
      function downloadText(text, filename, win = typeof window !== "undefined" ? window : void 0) {
        return downloadData(String(text ?? ""), filename, "text/markdown;charset=utf-8", win);
      }
      function downloadData(data, filename, type, win = typeof window !== "undefined" ? window : void 0) {
        const doc = win?.document;
        const urlApi = win?.URL ?? (typeof URL !== "undefined" ? URL : void 0);
        const BlobCtor = win?.Blob ?? (typeof Blob !== "undefined" ? Blob : void 0);
        const schedule = win?.setTimeout ?? (typeof setTimeout !== "undefined" ? setTimeout : void 0);
        if (!doc || typeof doc.createElement !== "function" || !doc.body || !urlApi?.createObjectURL || typeof BlobCtor !== "function") {
          return false;
        }
        try {
          const blob = new BlobCtor([data ?? ""], { type: type || "application/octet-stream" });
          const href = urlApi.createObjectURL(blob);
          const link = doc.createElement("a");
          link.href = href;
          link.download = filename;
          doc.body.appendChild(link);
          try {
            link.click();
          } finally {
            link.remove?.();
            if (typeof urlApi.revokeObjectURL === "function") {
              if (typeof schedule === "function") schedule(() => urlApi.revokeObjectURL(href), 1e3);
              else urlApi.revokeObjectURL(href);
            }
          }
          return true;
        } catch {
          return false;
        }
      }
      function install3(win, i18n = {}) {
        const doc = win?.document;
        if (!doc || !doc.head || !doc.body) return () => {
        };
        const t = wrapT2(i18n.t, doc);
        const style = doc.createElement("style");
        style.id = STYLE_ID3;
        style.textContent = CSS3;
        doc.head.appendChild(style);
        const live = doc.createElement("div");
        live.id = LIVE_ID2;
        live.setAttribute("aria-live", "polite");
        live.setAttribute("role", "status");
        doc.body.appendChild(live);
        const timers = /* @__PURE__ */ new Set();
        const schedule = (fn, ms) => {
          const id = win.setTimeout(() => {
            timers.delete(id);
            fn();
          }, ms);
          timers.add(id);
          return id;
        };
        function announce(message) {
          live.textContent = "";
          schedule(() => {
            live.textContent = message;
          }, 20);
        }
        function setButtonVisual(btn, action, state) {
          const icon = state === "done" ? ICON_CHECK : action === "copy" ? ICON_COPY : ICON_DOWNLOAD;
          const textKey = action === "copy" ? state === "done" ? "copied" : state === "error" ? "copyFailed" : "copy" : state === "done" ? "downloaded" : state === "error" ? "downloadFailed" : "download";
          if (state === "idle") btn.removeAttribute("data-state");
          else btn.setAttribute("data-state", state);
          btn.innerHTML = `${icon}<span>${t(textKey)}</span>`;
        }
        function createBar(container) {
          const bar = doc.createElement("div");
          bar.setAttribute(BAR_ATTR, "");
          const group = doc.createElement("div");
          group.setAttribute(GROUP_ATTR, "");
          const copyBtn = doc.createElement("button");
          copyBtn.type = "button";
          copyBtn.className = "dshde-btn";
          copyBtn.setAttribute("data-action", "copy");
          copyBtn.setAttribute("aria-label", t("copyLabel"));
          copyBtn.title = t("copyTitle");
          setButtonVisual(copyBtn, "copy", "idle");
          const downloadBtn = doc.createElement("button");
          downloadBtn.type = "button";
          downloadBtn.className = "dshde-btn";
          downloadBtn.setAttribute("data-action", "download");
          downloadBtn.setAttribute("aria-label", t("downloadLabel"));
          downloadBtn.title = t("downloadTitle");
          setButtonVisual(downloadBtn, "download", "idle");
          let copyReset = 0;
          let saveReset = 0;
          copyBtn.addEventListener("click", async (e) => {
            e.preventDefault();
            e.stopPropagation();
            const md = domToMarkdown(container);
            const ok = md !== "" && await copyText(md, win);
            setButtonVisual(copyBtn, "copy", ok ? "done" : "error");
            announce(t(ok ? "copiedStatus" : "copyFailedStatus"));
            if (copyReset) win.clearTimeout(copyReset);
            copyReset = schedule(() => setButtonVisual(copyBtn, "copy", "idle"), FEEDBACK_MS);
          });
          downloadBtn.addEventListener("click", (e) => {
            e.preventDefault();
            e.stopPropagation();
            const md = domToMarkdown(container);
            const filename = filenameFromDocument(container);
            const ok = md !== "" && downloadText(md, filename, win);
            setButtonVisual(downloadBtn, "download", ok ? "done" : "error");
            announce(t(ok ? "downloadedStatus" : "downloadFailedStatus", { name: filename }));
            if (saveReset) win.clearTimeout(saveReset);
            saveReset = schedule(() => setButtonVisual(downloadBtn, "download", "idle"), FEEDBACK_MS);
          });
          group.appendChild(copyBtn);
          group.appendChild(downloadBtn);
          bar.appendChild(group);
          return bar;
        }
        function isOwnNode(node) {
          if (!node) return false;
          if (node === live || live.contains?.(node)) return true;
          if (node.nodeType === 1 && (node.hasAttribute?.(BAR_ATTR) || node.closest?.(`[${BAR_ATTR}]`))) return true;
          return false;
        }
        function decorate() {
          const targets = findDocumentContainers(doc);
          const targetSet = new Set(targets);
          for (const el of targets) {
            const existing = Array.from(el.children ?? []).find((c) => c.hasAttribute?.(BAR_ATTR));
            if (!existing) {
              const bar = createBar(el);
              if (typeof el.prepend === "function") el.prepend(bar);
              else el.insertBefore(bar, el.firstChild);
            }
          }
          for (const bar of Array.from(doc.querySelectorAll(`[${BAR_ATTR}]`))) {
            if (!targetSet.has(bar.parentElement)) bar.remove();
          }
        }
        function relabel() {
          for (const btn of Array.from(doc.querySelectorAll(`[${BAR_ATTR}] .dshde-btn`))) {
            const action = btn.getAttribute("data-action");
            const state = btn.getAttribute("data-state") || "idle";
            btn.setAttribute("aria-label", t(action === "copy" ? "copyLabel" : "downloadLabel"));
            btn.title = t(action === "copy" ? "copyTitle" : "downloadTitle");
            setButtonVisual(btn, action, state);
          }
        }
        let frame = 0;
        function scheduleDecorate() {
          if (frame) return;
          frame = win.requestAnimationFrame(() => {
            frame = 0;
            decorate();
          });
        }
        const observer = new win.MutationObserver((records) => {
          if (records.every((r) => isOwnNode(r.target) || r.type === "childList" && [...r.addedNodes, ...r.removedNodes].every(isOwnNode))) return;
          scheduleDecorate();
        });
        observer.observe(doc.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "aria-hidden", "data-state", "data-active", "style"] });
        decorate();
        const unsubscribe = typeof i18n.subscribe === "function" ? i18n.subscribe(relabel) : null;
        return () => {
          observer.disconnect();
          if (frame) win.cancelAnimationFrame(frame);
          for (const id of timers) win.clearTimeout(id);
          timers.clear();
          unsubscribe?.();
          for (const bar of Array.from(doc.querySelectorAll(`[${BAR_ATTR}]`))) bar.remove();
          live.remove();
          style.remove();
        };
      }
      
      // src/path-copy.js
      var path_copy_exports = {};
      __export(path_copy_exports, {
        COPIED_ATTR: () => COPIED_ATTR,
        CSS: () => CSS4,
        MARK_ATTR: () => MARK_ATTR2,
        NS: () => NS4,
        PATH_SELECTOR: () => PATH_SELECTOR,
        de: () => de5,
        dictionaries: () => dictionaries5,
        en: () => en5,
        es: () => es5,
        fr: () => fr5,
        install: () => install4,
        ja: () => ja5,
        ko: () => ko5,
        pathOf: () => pathOf,
        placeTip: () => placeTip,
        pt: () => pt5,
        ru: () => ru5,
        zh: () => zh5
      });
      var NS4 = "dsh-path-copy";
      var MARK_ATTR2 = "data-dsh-path-copy";
      var COPIED_ATTR = "data-dsh-path-copied";
      var PATH_SELECTOR = "[data-textpreview-path], [data-files-path]";
      var STYLE_ID4 = "dsh-path-copy-style";
      var LIVE_ID3 = "dsh-path-copy-live";
      var TIP_ID2 = "dsh-path-copy-tip";
      var FEEDBACK_MS2 = 1400;
      var EDGE2 = 8;
      var ko5 = {
        hint: "누르면 전체 경로를 복사해요",
        copied: "경로를 복사했어요",
        failed: "경로를 복사하지 못했어요"
      };
      var en5 = {
        hint: "Click to copy the full path",
        copied: "Path copied",
        failed: "Could not copy the path"
      };
      var zh5 = {
        hint: "点击复制完整路径",
        copied: "已复制路径",
        failed: "未能复制路径"
      };
      var ja5 = {
        hint: "クリックでフルパスをコピー",
        copied: "パスをコピーしました",
        failed: "パスをコピーできませんでした"
      };
      var es5 = {
        hint: "Haz clic para copiar la ruta completa",
        copied: "Ruta copiada",
        failed: "No se pudo copiar la ruta"
      };
      var fr5 = {
        hint: "Cliquez pour copier le chemin complet",
        copied: "Chemin copié",
        failed: "Impossible de copier le chemin"
      };
      var de5 = {
        hint: "Klicken, um den vollständigen Pfad zu kopieren",
        copied: "Pfad kopiert",
        failed: "Pfad konnte nicht kopiert werden"
      };
      var ru5 = {
        hint: "Нажмите, чтобы скопировать полный путь",
        copied: "Путь скопирован",
        failed: "Не удалось скопировать путь"
      };
      var pt5 = {
        hint: "Clique para copiar o caminho completo",
        copied: "Caminho copiado",
        failed: "Não foi possível copiar o caminho"
      };
      var dictionaries5 = { en: en5, ko: ko5, zh: zh5, ja: ja5, es: es5, fr: fr5, de: de5, ru: ru5, pt: pt5 };
      function wrapT3(rawT, doc) {
        const lang = String(doc?.documentElement?.lang || "ko").trim().toLowerCase().split(/[-_]/)[0];
        const dict = dictionaries5[lang] ?? en5;
        return (key) => {
          let value;
          try {
            value = typeof rawT === "function" ? rawT(key) : void 0;
          } catch {
            value = void 0;
          }
          if (typeof value === "string" && value !== "" && value !== key && !value.endsWith(`.${key}`)) return value;
          return dict[key] ?? en5[key] ?? key;
        };
      }
      var CSS4 = `
      [${MARK_ATTR2}]{cursor:pointer;box-sizing:border-box;min-height:28px;align-items:center;border-radius:4px;transition:background-color .12s ease,box-shadow .12s ease}
      @media (pointer:coarse){[${MARK_ATTR2}]{min-height:44px}}
      [${MARK_ATTR2}]:hover,[${MARK_ATTR2}][${COPIED_ATTR}]{background:var(--dsw-alias-interactive-bg-hover,rgba(38,49,72,.08));box-shadow:0 0 0 3px var(--dsw-alias-interactive-bg-hover,rgba(38,49,72,.08))}
      [${MARK_ATTR2}]:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary,#3d7be0);outline-offset:2px}
      #${TIP_ID2}{position:fixed;z-index:2147483000;box-sizing:border-box;max-width:calc(100vw - ${EDGE2 * 2}px);padding:4px 8px;border-radius:6px;background:var(--dsw-alias-label-primary,#1f2329);color:var(--dsw-alias-bg-layer-1,#fff);font:12px/18px var(--dsw-font-family,-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Segoe UI",sans-serif);white-space:nowrap;pointer-events:none;opacity:0;transform:translateY(-2px);transition:opacity .12s ease,transform .12s ease}
      #${TIP_ID2}[data-show]{opacity:1;transform:none}
      #${LIVE_ID3}{position:fixed;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
      @media (prefers-reduced-motion:reduce){[${MARK_ATTR2}],#${TIP_ID2}{transition:none}}
      `;
      function pathOf(el) {
        const title = el?.getAttribute?.("title");
        if (title && title.trim()) return title;
        return String(el?.textContent ?? "").trim();
      }
      function hasSelectionIn(win, el) {
        const sel = win.getSelection?.();
        if (!sel || sel.isCollapsed || sel.rangeCount === 0) return false;
        const node = sel.getRangeAt(0).commonAncestorContainer;
        return !!node && (node === el || el.contains(node));
      }
      function placeTip(anchorRect, tipSize, viewport) {
        const maxLeft = Math.max(EDGE2, viewport.width - EDGE2 - tipSize.width);
        const left = Math.min(maxLeft, Math.max(EDGE2, anchorRect.left + anchorRect.width / 2 - tipSize.width / 2));
        let top = anchorRect.bottom + 6;
        if (top + tipSize.height > viewport.height - EDGE2) top = Math.max(EDGE2, anchorRect.top - 6 - tipSize.height);
        return { left: Math.round(left), top: Math.round(top) };
      }
      function visibleTextRect(el) {
        const box = el.getBoundingClientRect();
        const inner = el.firstElementChild?.getBoundingClientRect?.();
        if (!inner || inner.width === 0) return box;
        const left = Math.max(box.left, inner.left);
        const right = Math.min(box.right, inner.right);
        return { left, right, width: Math.max(0, right - left), top: box.top, bottom: box.bottom, height: box.height };
      }
      function install4(win, i18n = {}) {
        const doc = win?.document;
        if (!doc?.body || typeof doc.addEventListener !== "function") return () => {
        };
        const t = wrapT3(i18n.t, doc);
        const style = doc.createElement("style");
        style.id = STYLE_ID4;
        style.textContent = CSS4;
        doc.head.appendChild(style);
        const live = doc.createElement("div");
        live.id = LIVE_ID3;
        live.setAttribute("role", "status");
        live.setAttribute("aria-live", "polite");
        doc.body.appendChild(live);
        const tip = doc.createElement("div");
        tip.id = TIP_ID2;
        tip.setAttribute("aria-hidden", "true");
        doc.body.appendChild(tip);
        const marked = /* @__PURE__ */ new Map();
        function mark(el) {
          if (el.hasAttribute(MARK_ATTR2)) return;
          const added = ["aria-description"];
          el.setAttribute(MARK_ATTR2, "");
          if (!el.hasAttribute("tabindex")) {
            el.setAttribute("tabindex", "0");
            added.push("tabindex");
          }
          if (!el.hasAttribute("role")) {
            el.setAttribute("role", "button");
            added.push("role");
          }
          el.setAttribute("aria-description", t("hint"));
          marked.set(el, added);
        }
        function scan() {
          for (const el of Array.from(doc.querySelectorAll(PATH_SELECTOR))) mark(el);
        }
        function relabel() {
          for (const el of marked.keys()) {
            if (el.isConnected) el.setAttribute("aria-description", t("hint"));
            else marked.delete(el);
          }
        }
        let hideTimer = 0;
        let copiedEl = null;
        function feedback(el, message) {
          win.clearTimeout(hideTimer);
          copiedEl?.removeAttribute(COPIED_ATTR);
          copiedEl = el;
          el.setAttribute(COPIED_ATTR, "");
          tip.textContent = message;
          tip.removeAttribute("data-show");
          const size = { width: tip.offsetWidth, height: tip.offsetHeight };
          const pos = placeTip(visibleTextRect(el), size, { width: win.innerWidth, height: win.innerHeight });
          tip.style.left = `${pos.left}px`;
          tip.style.top = `${pos.top}px`;
          tip.setAttribute("data-show", "");
          live.textContent = "";
          win.setTimeout(() => {
            live.textContent = message;
          }, 20);
          hideTimer = win.setTimeout(() => {
            tip.removeAttribute("data-show");
            el.removeAttribute(COPIED_ATTR);
            if (copiedEl === el) copiedEl = null;
          }, FEEDBACK_MS2);
        }
        async function copyFrom(el) {
          const path = pathOf(el);
          if (!path) return;
          const ok = await copyText(path, win);
          feedback(el, t(ok ? "copied" : "failed"));
        }
        const target = (event) => {
          const el = event.target?.closest?.(PATH_SELECTOR);
          return el && el.hasAttribute(MARK_ATTR2) ? el : null;
        };
        function onClick(event) {
          if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          const el = target(event);
          if (!el || hasSelectionIn(win, el)) return;
          void copyFrom(el);
        }
        function onKeyDown(event) {
          if (event.key !== "Enter" && event.key !== " ") return;
          const el = target(event);
          if (!el || event.target !== el) return;
          event.preventDefault();
          void copyFrom(el);
        }
        scan();
        const observer = typeof win.MutationObserver === "function" ? new win.MutationObserver(scan) : null;
        observer?.observe(doc.body, { childList: true, subtree: true });
        const offLocale = typeof i18n.subscribe === "function" ? i18n.subscribe(relabel) : void 0;
        doc.addEventListener("click", onClick);
        doc.addEventListener("keydown", onKeyDown);
        return () => {
          observer?.disconnect();
          if (typeof offLocale === "function") offLocale();
          doc.removeEventListener("click", onClick);
          doc.removeEventListener("keydown", onKeyDown);
          win.clearTimeout(hideTimer);
          for (const [el, added] of marked) {
            el.removeAttribute(MARK_ATTR2);
            el.removeAttribute(COPIED_ATTR);
            for (const name of added) el.removeAttribute(name);
          }
          marked.clear();
          style.remove();
          live.remove();
          tip.remove();
        };
      }
      
      // src/scroll-nav.js
      var scroll_nav_exports = {};
      __export(scroll_nav_exports, {
        DESKTOP_IDLE_HIDE_MS: () => DESKTOP_IDLE_HIDE_MS,
        DIRECTION_DELTA_PX: () => DIRECTION_DELTA_PX,
        EDGE_THRESHOLD: () => EDGE_THRESHOLD,
        FAB_ATTR: () => FAB_ATTR,
        MOBILE_IDLE_HIDE_MS: () => MOBILE_IDLE_HIDE_MS,
        MOBILE_REVEAL_DISTANCE: () => MOBILE_REVEAL_DISTANCE,
        NS: () => NS5,
        SCROLLABLE_THRESHOLD: () => SCROLLABLE_THRESHOLD,
        STYLE_ID: () => STYLE_ID5,
        computeFabPlacement: () => computeFabPlacement,
        computeScrollNavState: () => computeScrollNavState,
        de: () => de6,
        dictionaries: () => dictionaries6,
        en: () => en6,
        es: () => es6,
        findDocumentRoots: () => findDocumentRoots,
        findScrollContainer: () => findScrollContainer,
        fr: () => fr6,
        install: () => install5,
        ja: () => ja6,
        ko: () => ko6,
        pt: () => pt6,
        ru: () => ru6,
        zh: () => zh6
      });
      var NS5 = "dsh-scroll-nav";
      var FAB_ATTR = "data-dsh-scroll-nav";
      var STYLE_ID5 = "dsh-scroll-nav-style";
      var EDGE_THRESHOLD = 80;
      var SCROLLABLE_THRESHOLD = 160;
      var DESKTOP_IDLE_HIDE_MS = 2200;
      var MOBILE_IDLE_HIDE_MS = 1400;
      var MOBILE_REVEAL_DISTANCE = 24;
      var DIRECTION_DELTA_PX = 6;
      var EXPLICIT_SCOPE2 = '[data-plan-preview], [data-document-markdown], [data-markdown-variant="document"], [data-plan-markdown], [data-plan-document]';
      var MARKDOWN_ANY2 = "[data-markdown-variant], .ds-markdown, .markdown-body";
      var PANE_SCOPE2 = '[role="tabpanel"], aside, [data-sidebar], [data-sidebar-right], [data-panel]';
      var EXCLUDE_ANCESTOR2 = "[data-plugin], .dshmdc, .dpv-root, .dpv-panel, #local-footnote-hover-tip, [data-footnotes], [data-message-id], [data-turn-id], [data-conversation-message], .chat-message";
      var NON_DOC_DESCENDANT2 = 'textarea, [contenteditable="true"], [role="switch"], .cm-editor, .monaco-editor, .xterm';
      var MD_BLOCK_TAGS2 = /* @__PURE__ */ new Set(["P", "H1", "H2", "H3", "H4", "H5", "H6", "UL", "OL", "TABLE", "PRE", "BLOCKQUOTE"]);
      var FILE_TEXT_SCOPE = "[data-textpreview-plain]";
      var CODE_CONTENT = "[data-code-block-content]";
      var CODE_PREVIEW = "[data-code-preview]";
      var READING_VIEW = "[data-dshrd-view]";
      var ko6 = {
        navLabel: "문서 이동",
        toTop: "맨 위로 이동",
        toBottom: "맨 아래로 이동"
      };
      var en6 = {
        navLabel: "Document navigation",
        toTop: "Scroll to top",
        toBottom: "Scroll to bottom"
      };
      var zh6 = {
        navLabel: "文档导航",
        toTop: "回到顶部",
        toBottom: "跳到底部"
      };
      var ja6 = {
        navLabel: "ドキュメント移動",
        toTop: "一番上へ移動",
        toBottom: "一番下へ移動"
      };
      var es6 = {
        navLabel: "Navegación del documento",
        toTop: "Ir arriba",
        toBottom: "Ir abajo"
      };
      var fr6 = {
        navLabel: "Navigation dans le document",
        toTop: "Aller en haut",
        toBottom: "Aller en bas"
      };
      var de6 = {
        navLabel: "Dokumentnavigation",
        toTop: "Nach oben",
        toBottom: "Nach unten"
      };
      var ru6 = {
        navLabel: "Навигация по документу",
        toTop: "Вверх",
        toBottom: "Вниз"
      };
      var pt6 = {
        navLabel: "Navegação do documento",
        toTop: "Ir para o topo",
        toBottom: "Ir para o fim"
      };
      var dictionaries6 = { en: en6, ko: ko6, zh: zh6, ja: ja6, es: es6, fr: fr6, de: de6, ru: ru6, pt: pt6 };
      function wrapT4(rawT, doc) {
        const lang = String(doc?.documentElement?.lang || "ko").trim().toLowerCase().split(/[-_]/)[0];
        const fallback = dictionaries6[lang] ?? en6;
        return (key) => {
          let value;
          try {
            value = typeof rawT === "function" ? rawT(key) : void 0;
          } catch {
            value = void 0;
          }
          if (typeof value === "string" && value !== "" && value !== key && !value.endsWith(`.${key}`)) return value;
          return fallback[key] ?? en6[key] ?? key;
        };
      }
      var ICON_UP = '<svg class="dshsn-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m5 12 7-7 7 7"/><path d="M12 19V5"/></svg>';
      var ICON_DOWN2 = '<svg class="dshsn-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 5v14"/><path d="m19 12-7 7-7-7"/></svg>';
      var CSS5 = `
      [${FAB_ATTR}]{
        --dshsn-bg:rgba(255,255,255,.86);
        --dshsn-border:var(--dsw-alias-border-l1,rgba(15,23,42,.12));
        --dshsn-fg:var(--dsw-alias-label-secondary,#5a6270);
        --dshsn-accent:var(--dsw-alias-state-business-primary,#3d7be0);
        --dshsn-accent-soft:var(--dsw-alias-state-business-tertiary,rgba(61,123,224,.12));
        --dshsn-shadow:0 8px 24px rgba(15,23,42,.11),0 2px 6px rgba(15,23,42,.06),inset 0 1px 0 rgba(255,255,255,.72);
        --dshsn-ring:var(--dsw-focus-ring-color,var(--dshsn-accent));
        position:fixed;
        z-index:2147482000;
        box-sizing:border-box;
        display:flex;
        flex-direction:column;
        align-items:center;
        padding:4px;
        border-radius:9999px;
        background:var(--dshsn-bg);
        border:1px solid var(--dshsn-border);
        box-shadow:var(--dshsn-shadow);
        backdrop-filter:blur(14px) saturate(160%);
        -webkit-backdrop-filter:blur(14px) saturate(160%);
        opacity:0;
        visibility:hidden;
        transform:translateY(10px) scale(.94);
        pointer-events:none;
        user-select:none;
        -webkit-user-select:none;
      }
      body[data-ds-dark-theme] [${FAB_ATTR}],:root[data-theme="dark"] [${FAB_ATTR}]{
        --dshsn-bg:rgba(28,30,36,.86);
        --dshsn-border:var(--dsw-alias-border-l1,rgba(255,255,255,.14));
        --dshsn-fg:var(--dsw-alias-label-secondary,#b4b8c0);
        --dshsn-accent:var(--dsw-alias-state-business-primary,#7aaaff);
        --dshsn-accent-soft:var(--dsw-alias-state-business-tertiary,rgba(122,170,255,.18));
        --dshsn-shadow:0 10px 28px rgba(0,0,0,.55),0 2px 8px rgba(0,0,0,.38),inset 0 1px 0 rgba(255,255,255,.08);
      }
      [${FAB_ATTR}][data-layout="horizontal"]{
        flex-direction:row;
        padding:3px;
      }
      [${FAB_ATTR}].is-visible{
        opacity:1;
        visibility:visible;
        transform:translateY(0) scale(1);
        pointer-events:auto;
      }
      [${FAB_ATTR}] .dshsn-btn{
        position:relative;
        display:inline-flex;
        align-items:center;
        justify-content:center;
        box-sizing:border-box;
        width:44px;
        height:44px;
        margin:0;
        padding:0;
        border:0;
        border-radius:9999px;
        background:transparent;
        color:var(--dshsn-fg);
        cursor:pointer;
        -webkit-tap-highlight-color:transparent;
      }
      [${FAB_ATTR}] .dshsn-btn[hidden],[${FAB_ATTR}] .dshsn-divider[hidden]{
        display:none;
      }
      [${FAB_ATTR}] .dshsn-btn.is-active-dir{
        background:var(--dshsn-accent-soft);
        color:var(--dshsn-accent);
      }
      [${FAB_ATTR}] .dshsn-icon{
        display:block;
        flex:none;
        width:18px;
        height:18px;
        pointer-events:none;
      }
      @media (hover:hover){
        [${FAB_ATTR}] .dshsn-btn:hover{
          background:var(--dshsn-accent-soft);
          color:var(--dshsn-accent);
        }
        [${FAB_ATTR}] .dshsn-btn--up:hover .dshsn-icon{
          transform:translateY(-2px);
        }
        [${FAB_ATTR}] .dshsn-btn--down:hover .dshsn-icon{
          transform:translateY(2px);
        }
      }
      [${FAB_ATTR}] .dshsn-btn:active{
        transform:scale(.92);
        background:var(--dshsn-accent-soft);
        color:var(--dshsn-accent);
      }
      [${FAB_ATTR}] .dshsn-btn:focus{
        outline:none;
      }
      [${FAB_ATTR}] .dshsn-btn:focus-visible{
        outline:2px solid var(--dshsn-ring);
        outline-offset:-2px;
      }
      [${FAB_ATTR}] .dshsn-divider{
        flex:none;
        width:22px;
        height:1px;
        margin:2px 0;
        background:var(--dshsn-border);
        opacity:.75;
      }
      [${FAB_ATTR}][data-layout="horizontal"] .dshsn-divider{
        width:1px;
        height:20px;
        margin:0 2px;
      }
      @media (prefers-reduced-motion:no-preference){
        [${FAB_ATTR}]{
          transition:opacity .24s ease,transform .24s cubic-bezier(.16,1,.3,1),visibility .24s ease;
        }
        [${FAB_ATTR}] .dshsn-btn{
          transition:background-color .16s ease,color .16s ease,transform .14s ease;
        }
        [${FAB_ATTR}] .dshsn-icon{
          transition:transform .16s cubic-bezier(.16,1,.3,1);
        }
      }
      @media (prefers-reduced-motion:reduce){
        [${FAB_ATTR}],[${FAB_ATTR}] .dshsn-btn,[${FAB_ATTR}] .dshsn-icon{
          transition:none;
        }
      }
      `;
      function isHiddenElement2(el) {
        if (!el || el.nodeType !== 1) return true;
        if (el.hidden || el.getAttribute?.("aria-hidden") === "true") return true;
        if (el.style?.display === "none" || el.style?.visibility === "hidden") return true;
        return false;
      }
      function isVisibleInTree2(el) {
        for (let cur = el; cur && cur.nodeType === 1; cur = cur.parentElement) {
          if (isHiddenElement2(cur)) return false;
        }
        return true;
      }
      function isMarkdownDocContainer2(container, doc) {
        if (!container || container === doc.body || container === doc.documentElement) return false;
        if (container.closest?.(EXCLUDE_ANCESTOR2)) return false;
        if (container.querySelector?.(NON_DOC_DESCENDANT2)) return false;
        const kids = Array.from(container.children ?? []).filter((c) => !c.hasAttribute?.("data-dsh-doc-export-bar"));
        const blockCount = kids.filter((c) => MD_BLOCK_TAGS2.has(c.tagName)).length;
        const hasHeading = kids.some((c) => c.tagName === "H1" || c.tagName === "H2");
        return hasHeading && blockCount >= 2;
      }
      function findDocumentRoots(doc) {
        if (!doc || typeof doc.querySelectorAll !== "function") return [];
        const picked = [];
        const add = (el) => {
          if (!el || el === doc.body || el === doc.documentElement) return;
          if (el.closest?.(EXCLUDE_ANCESTOR2)) return;
          if (!isVisibleInTree2(el)) return;
          if (picked.some((p) => p === el || p.contains?.(el) || el.contains?.(p))) return;
          picked.push(el);
        };
        for (const el of Array.from(doc.querySelectorAll(EXPLICIT_SCOPE2))) {
          if (el.parentElement?.closest?.(EXPLICIT_SCOPE2)) continue;
          add(el);
        }
        const hasComposer = !!doc.querySelector?.('textarea, [contenteditable="true"]');
        for (const el of Array.from(doc.querySelectorAll(MARKDOWN_ANY2))) {
          if (el.closest?.(EXCLUDE_ANCESTOR2)) continue;
          const pane = el.closest?.(PANE_SCOPE2);
          if (pane) {
            if (pane.querySelector?.(NON_DOC_DESCENDANT2)) continue;
            add(el);
          } else if (!hasComposer && isMarkdownDocContainer2(el, doc)) {
            add(el);
          }
        }
        const panes = Array.from(doc.querySelectorAll(PANE_SCOPE2));
        const roots = panes.length > 0 ? panes : !hasComposer && doc.body ? [doc.body] : [];
        for (const pane of roots) {
          if (!isVisibleInTree2(pane)) continue;
          if (pane.closest?.(EXCLUDE_ANCESTOR2)) continue;
          if (pane.querySelector?.(NON_DOC_DESCENDANT2)) continue;
          if (picked.some((p) => pane.contains?.(p) || p.contains?.(pane))) continue;
          const heading = pane.querySelector?.("h1, h2");
          const host = heading?.parentElement;
          if (host && isMarkdownDocContainer2(host, doc)) add(host);
        }
        for (const el of Array.from(doc.querySelectorAll(FILE_TEXT_SCOPE))) add(el);
        for (const el of Array.from(doc.querySelectorAll(CODE_CONTENT))) {
          if (el.closest?.(CODE_PREVIEW)) add(el);
        }
        for (const el of Array.from(doc.querySelectorAll(READING_VIEW))) add(el);
        return picked;
      }
      var SCROLL_OVERFLOW = /* @__PURE__ */ new Set(["auto", "scroll", "overlay"]);
      function findScrollContainer(docEl, doc, win) {
        if (!docEl || !doc) return null;
        const hasComposer = !!doc.querySelector?.(NON_DOC_DESCENDANT2);
        for (let cur = docEl; cur && cur.nodeType === 1; cur = cur.parentElement) {
          if (cur.closest?.(EXCLUDE_ANCESTOR2) && cur !== docEl) return null;
          if (cur === doc.body || cur === doc.documentElement) {
            if (hasComposer) return null;
            return doc.scrollingElement || doc.documentElement || doc.body;
          }
          if (cur.querySelector?.(NON_DOC_DESCENDANT2)) return null;
          if (typeof cur.matches === "function" && cur.matches("[data-plan-preview], [data-textpreview-body]")) {
            return cur;
          }
          const overflowY = win?.getComputedStyle?.(cur)?.overflowY || cur.style?.overflowY || "";
          if (SCROLL_OVERFLOW.has(overflowY)) return cur;
        }
        return hasComposer ? null : doc.scrollingElement || doc.documentElement || null;
      }
      function computeScrollNavState({
        scrollTop = 0,
        scrollHeight = 0,
        clientHeight = 0,
        lastScrollTop = 0,
        scrollDirection = null,
        mobileAccumulatedDelta = 0
      }) {
        const maxScroll = Math.max(0, scrollHeight - clientHeight);
        const isScrollable = maxScroll > SCROLLABLE_THRESHOLD;
        const delta = scrollTop - lastScrollTop;
        let nextDirection = scrollDirection;
        let nextLastScrollTop = lastScrollTop;
        let nextMobileAccumulatedDelta = mobileAccumulatedDelta;
        if (Math.abs(delta) >= DIRECTION_DELTA_PX) {
          const dir = delta > 0 ? "down" : "up";
          if (nextDirection && nextDirection !== dir) {
            nextMobileAccumulatedDelta = 0;
          }
          nextDirection = dir;
          nextMobileAccumulatedDelta += Math.abs(delta);
          nextLastScrollTop = scrollTop;
        }
        const showUp = isScrollable && scrollTop > EDGE_THRESHOLD;
        const showDown = isScrollable && scrollTop < maxScroll - EDGE_THRESHOLD;
        return {
          isScrollable,
          maxScroll,
          showUp,
          showDown,
          nextDirection,
          nextLastScrollTop,
          nextMobileAccumulatedDelta
        };
      }
      function computeFabPlacement({
        isRoot = false,
        rect = null,
        viewportWidth = 0,
        viewportHeight = 0,
        fabWidth = 52,
        mobile = false
      }) {
        if (isRoot) {
          if (mobile) {
            const left = Math.round(Math.max(8, (viewportWidth - fabWidth) / 2));
            return { visible: true, horizontal: true, left, right: null, bottom: 12 };
          }
          return { visible: true, horizontal: false, left: null, right: 24, bottom: 24 };
        }
        if (!rect) return { visible: false, horizontal: false, left: null, right: 16, bottom: 16 };
        const visLeft = Math.max(0, rect.left);
        const visRight = Math.min(viewportWidth, rect.right);
        const visTop = Math.max(0, rect.top);
        const visBottom = Math.min(viewportHeight, rect.bottom);
        const visW = visRight - visLeft;
        const visH = visBottom - visTop;
        if (visW < 120 || visH < 160) {
          return { visible: false, horizontal: false, left: null, right: 16, bottom: 16 };
        }
        if (mobile) {
          const rawLeft = visLeft + (visW - fabWidth) / 2;
          const left = Math.round(Math.min(Math.max(8, rawLeft), Math.max(8, viewportWidth - fabWidth - 8)));
          const bottom2 = Math.round(Math.max(8, viewportHeight - visBottom + 12));
          return { visible: true, horizontal: true, left, right: null, bottom: bottom2 };
        }
        const inset = visW < 260 ? 10 : 16;
        const right = Math.round(Math.max(8, viewportWidth - visRight + inset));
        const bottom = Math.round(Math.max(8, viewportHeight - visBottom + inset));
        return { visible: true, horizontal: false, left: null, right, bottom };
      }
      function getScrollMetrics(scroller, isRoot, doc, win) {
        if (isRoot) {
          const el = doc.scrollingElement || doc.documentElement || doc.body;
          const scrollTop = win.scrollY ?? el?.scrollTop ?? 0;
          const clientHeight = win.innerHeight || doc.documentElement?.clientHeight || el?.clientHeight || 0;
          const scrollHeight = Math.max(el?.scrollHeight || 0, doc.body?.scrollHeight || 0);
          return { scrollTop, clientHeight, scrollHeight };
        }
        return {
          scrollTop: scroller.scrollTop || 0,
          clientHeight: scroller.clientHeight || 0,
          scrollHeight: scroller.scrollHeight || 0
        };
      }
      function scrollTargetTo(scroller, top, behavior, isRoot, win) {
        if (isRoot) {
          if (typeof win.scrollTo === "function") win.scrollTo({ top, behavior });
          else scroller.scrollTop = top;
          return;
        }
        if (typeof scroller.scrollTo === "function") scroller.scrollTo({ top, behavior });
        else scroller.scrollTop = top;
      }
      function createController(scroller, isRoot, doc, win, t, initialMode) {
        let mode = initialMode === "always" ? "always" : "auto";
        let rafId = 0;
        let hideTimer = 0;
        let isInteracting = false;
        let scrollDirection = null;
        let mobileAccumulatedDelta = 0;
        let lastScrollTop = getScrollMetrics(scroller, isRoot, doc, win).scrollTop;
        const fab = doc.createElement("div");
        fab.className = "dshsn-fab";
        fab.setAttribute(FAB_ATTR, "");
        fab.setAttribute("role", "group");
        fab.setAttribute("aria-label", t("navLabel"));
        const topBtn = doc.createElement("button");
        topBtn.type = "button";
        topBtn.className = "dshsn-btn dshsn-btn--up";
        topBtn.setAttribute("data-dir", "up");
        topBtn.setAttribute("aria-label", t("toTop"));
        topBtn.title = t("toTop");
        topBtn.innerHTML = ICON_UP;
        const divider = doc.createElement("span");
        divider.className = "dshsn-divider";
        divider.setAttribute("aria-hidden", "true");
        const bottomBtn = doc.createElement("button");
        bottomBtn.type = "button";
        bottomBtn.className = "dshsn-btn dshsn-btn--down";
        bottomBtn.setAttribute("data-dir", "down");
        bottomBtn.setAttribute("aria-label", t("toBottom"));
        bottomBtn.title = t("toBottom");
        bottomBtn.innerHTML = ICON_DOWN2;
        fab.appendChild(topBtn);
        fab.appendChild(divider);
        fab.appendChild(bottomBtn);
        doc.body.appendChild(fab);
        const isMobileViewport = () => win.matchMedia?.("(max-width: 768px)")?.matches === true || win.matchMedia?.("(pointer: coarse)")?.matches === true;
        const isFormInputFocused = () => {
          const el = doc.activeElement;
          return !!(el && typeof el.matches === "function" && el.matches('input, textarea, select, [contenteditable="true"]'));
        };
        const getScrollBehavior = () => win.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ? "auto" : "smooth";
        const hideFab = () => {
          win.clearTimeout(hideTimer);
          hideTimer = 0;
          mobileAccumulatedDelta = 0;
          fab.classList.remove("is-visible");
        };
        const scheduleAutoHide = () => {
          win.clearTimeout(hideTimer);
          if (mode === "always" || isInteracting) return;
          const delay = isMobileViewport() ? MOBILE_IDLE_HIDE_MS : DESKTOP_IDLE_HIDE_MS;
          hideTimer = win.setTimeout(() => {
            if (mode !== "always" && !isInteracting) {
              fab.classList.remove("is-visible");
            }
          }, delay);
        };
        const sync = ({ reveal = false } = {}) => {
          rafId = 0;
          if (!scroller.isConnected) {
            hideFab();
            return;
          }
          const mobile = isMobileViewport();
          const metrics = getScrollMetrics(scroller, isRoot, doc, win);
          const state = computeScrollNavState({
            ...metrics,
            lastScrollTop,
            scrollDirection,
            mobileAccumulatedDelta
          });
          scrollDirection = state.nextDirection;
          lastScrollTop = state.nextLastScrollTop;
          mobileAccumulatedDelta = state.nextMobileAccumulatedDelta;
          if (!state.isScrollable || mobile && isFormInputFocused() || !state.showUp && !state.showDown) {
            hideFab();
            return;
          }
          const viewportWidth = win.innerWidth || doc.documentElement?.clientWidth || 0;
          const viewportHeight = win.innerHeight || doc.documentElement?.clientHeight || 0;
          const rect = isRoot ? null : scroller.getBoundingClientRect?.();
          const placement = computeFabPlacement({
            isRoot,
            rect,
            viewportWidth,
            viewportHeight,
            fabWidth: fab.offsetWidth || (mobile ? 86 : 52),
            mobile
          });
          if (!placement.visible) {
            hideFab();
            return;
          }
          fab.setAttribute("data-layout", placement.horizontal ? "horizontal" : "vertical");
          fab.style.bottom = `${placement.bottom}px`;
          if (placement.left !== null) {
            fab.style.left = `${placement.left}px`;
            fab.style.right = "auto";
          } else {
            fab.style.left = "auto";
            fab.style.right = `${placement.right}px`;
          }
          topBtn.hidden = !state.showUp;
          bottomBtn.hidden = !state.showDown;
          divider.hidden = !(state.showUp && state.showDown);
          topBtn.classList.toggle("is-active-dir", state.showUp && state.showDown && scrollDirection === "up");
          bottomBtn.classList.toggle("is-active-dir", state.showUp && state.showDown && scrollDirection === "down");
          if (mode === "always") {
            win.clearTimeout(hideTimer);
            fab.classList.add("is-visible");
            return;
          }
          if (reveal) {
            if (mobile && !fab.classList.contains("is-visible") && mobileAccumulatedDelta < MOBILE_REVEAL_DISTANCE) {
              return;
            }
            fab.classList.add("is-visible");
            scheduleAutoHide();
          }
        };
        const scheduleSync = ({ reveal = false } = {}) => {
          if (rafId) return;
          rafId = win.requestAnimationFrame(() => sync({ reveal }));
        };
        const scrollTarget = isRoot ? win : scroller;
        const onScroll = () => scheduleSync({ reveal: true });
        const onResize = () => scheduleSync({ reveal: mode === "always" });
        scrollTarget.addEventListener("scroll", onScroll, { passive: true });
        win.addEventListener("resize", onResize, { passive: true });
        let ro = null;
        if (typeof win.ResizeObserver === "function") {
          ro = new win.ResizeObserver(onResize);
          ro.observe(scroller);
          if (!isRoot && scroller.firstElementChild) ro.observe(scroller.firstElementChild);
          if (doc.body && doc.body !== scroller) ro.observe(doc.body);
        }
        const onTopClick = (e) => {
          e.preventDefault();
          e.stopPropagation();
          scrollTargetTo(scroller, 0, getScrollBehavior(), isRoot, win);
          if (mode === "auto") {
            if (isMobileViewport()) hideFab();
            else scheduleAutoHide();
          }
        };
        const onBottomClick = (e) => {
          e.preventDefault();
          e.stopPropagation();
          const { scrollHeight } = getScrollMetrics(scroller, isRoot, doc, win);
          scrollTargetTo(scroller, scrollHeight, getScrollBehavior(), isRoot, win);
          if (mode === "auto") {
            if (isMobileViewport()) hideFab();
            else scheduleAutoHide();
          }
        };
        const onPointerEnter = () => {
          if (isMobileViewport()) return;
          isInteracting = true;
          win.clearTimeout(hideTimer);
        };
        const onPointerLeave = () => {
          if (isMobileViewport()) return;
          isInteracting = false;
          if (mode === "auto" && fab.classList.contains("is-visible")) scheduleAutoHide();
        };
        const onFocusIn = () => {
          isInteracting = true;
          win.clearTimeout(hideTimer);
        };
        const onFocusOut = (e) => {
          if (fab.contains(e.relatedTarget)) return;
          isInteracting = false;
          if (mode === "auto" && fab.classList.contains("is-visible")) scheduleAutoHide();
        };
        const onDocFocusIn = () => {
          if (isMobileViewport() && isFormInputFocused()) hideFab();
        };
        const onDocPointerDown = (e) => {
          if (mode === "auto" && isMobileViewport() && fab.classList.contains("is-visible") && !fab.contains(e.target)) {
            hideFab();
          }
        };
        topBtn.addEventListener("click", onTopClick);
        bottomBtn.addEventListener("click", onBottomClick);
        fab.addEventListener("pointerenter", onPointerEnter);
        fab.addEventListener("pointerleave", onPointerLeave);
        fab.addEventListener("focusin", onFocusIn);
        fab.addEventListener("focusout", onFocusOut);
        doc.addEventListener("focusin", onDocFocusIn);
        doc.addEventListener("pointerdown", onDocPointerDown, { passive: true });
        sync({ reveal: mode === "always" });
        return {
          setMode(nextMode) {
            const normalized = nextMode === "always" ? "always" : "auto";
            if (mode === normalized) return;
            mode = normalized;
            if (mode === "always") {
              win.clearTimeout(hideTimer);
              sync({ reveal: true });
            } else {
              hideFab();
            }
          },
          relabel() {
            fab.setAttribute("aria-label", t("navLabel"));
            topBtn.setAttribute("aria-label", t("toTop"));
            topBtn.title = t("toTop");
            bottomBtn.setAttribute("aria-label", t("toBottom"));
            bottomBtn.title = t("toBottom");
          },
          refresh() {
            scheduleSync({ reveal: mode === "always" });
          },
          dispose() {
            if (rafId) win.cancelAnimationFrame(rafId);
            win.clearTimeout(hideTimer);
            ro?.disconnect();
            scrollTarget.removeEventListener("scroll", onScroll);
            win.removeEventListener("resize", onResize);
            topBtn.removeEventListener("click", onTopClick);
            bottomBtn.removeEventListener("click", onBottomClick);
            fab.removeEventListener("pointerenter", onPointerEnter);
            fab.removeEventListener("pointerleave", onPointerLeave);
            fab.removeEventListener("focusin", onFocusIn);
            fab.removeEventListener("focusout", onFocusOut);
            doc.removeEventListener("focusin", onDocFocusIn);
            doc.removeEventListener("pointerdown", onDocPointerDown);
            fab.remove();
          }
        };
      }
      function install5(win, i18n = {}, initialMode = "auto") {
        const doc = win?.document;
        if (!doc || !doc.head || !doc.body) {
          return { setMode() {
          }, dispose() {
          } };
        }
        const t = wrapT4(i18n.t, doc);
        let mode = initialMode === "always" ? "always" : "auto";
        const style = doc.createElement("style");
        style.id = STYLE_ID5;
        style.textContent = CSS5;
        doc.head.appendChild(style);
        const controllers = /* @__PURE__ */ new Map();
        let scanFrame = 0;
        const isRootScroller = (el) => el === doc.documentElement || el === doc.body || el === doc.scrollingElement;
        const reconcile = () => {
          scanFrame = 0;
          const roots = findDocumentRoots(doc);
          const activeScrollers = /* @__PURE__ */ new Set();
          for (const root of roots) {
            const scroller = findScrollContainer(root, doc, win);
            if (scroller && isVisibleInTree2(scroller)) activeScrollers.add(scroller);
          }
          for (const [scroller, ctrl] of controllers) {
            if (!activeScrollers.has(scroller) || !scroller.isConnected) {
              ctrl.dispose();
              controllers.delete(scroller);
            } else {
              ctrl.refresh();
            }
          }
          for (const scroller of activeScrollers) {
            if (!controllers.has(scroller)) {
              controllers.set(scroller, createController(scroller, isRootScroller(scroller), doc, win, t, mode));
            }
          }
        };
        const scheduleReconcile = () => {
          if (scanFrame) return;
          scanFrame = win.requestAnimationFrame(reconcile);
        };
        const isOwnNode = (node) => {
          if (!node) return false;
          return node.nodeType === 1 && (node.hasAttribute?.(FAB_ATTR) || !!node.closest?.(`[${FAB_ATTR}]`));
        };
        const observer = new win.MutationObserver((records) => {
          if (records.every((r) => isOwnNode(r.target) || r.type === "childList" && [...r.addedNodes, ...r.removedNodes].every(isOwnNode))) return;
          scheduleReconcile();
        });
        observer.observe(doc.body, {
          childList: true,
          subtree: true,
          attributes: true,
          attributeFilter: ["hidden", "aria-hidden", "data-state", "data-active", "style"]
        });
        reconcile();
        const unsubscribe = typeof i18n.subscribe === "function" ? i18n.subscribe(() => {
          for (const ctrl of controllers.values()) ctrl.relabel();
        }) : null;
        return {
          setMode(nextMode) {
            mode = nextMode === "always" ? "always" : "auto";
            for (const ctrl of controllers.values()) ctrl.setMode(mode);
          },
          dispose() {
            observer.disconnect();
            if (scanFrame) win.cancelAnimationFrame(scanFrame);
            unsubscribe?.();
            for (const ctrl of controllers.values()) ctrl.dispose();
            controllers.clear();
            style.remove();
          }
        };
      }
      
      // src/file-actions.jsx
      var file_actions_exports = {};
      __export(file_actions_exports, {
        ACTION_SLOT: () => ACTION_SLOT,
        CSS: () => CSS7,
        NS: () => NS6,
        SERVICES: () => SERVICES2,
        VIEWERS: () => VIEWERS,
        VIEWER_KEYS: () => VIEWER_KEYS,
        baseNameOf: () => baseNameOf,
        createFileActions: () => createFileActions,
        de: () => de7,
        decodeUtf8: () => decodeUtf8,
        dictionaries: () => dictionaries7,
        en: () => en7,
        es: () => es7,
        extensionOf: () => extensionOf,
        fr: () => fr7,
        ja: () => ja7,
        ko: () => ko7,
        loadFileBytes: () => loadFileBytes,
        loadFileText: () => loadFileText,
        mimeTypeOf: () => mimeTypeOf,
        parseSessionFile: () => parseSessionFile,
        pt: () => pt7,
        ru: () => ru7,
        saveFile: () => saveFile,
        supportsContent: () => supportsContent,
        zh: () => zh7
      });
      var import_react4 = __toESM(require("react"), 1);
      var import_react_dom = require("react-dom");
      
      // src/reading-view.jsx
      var reading_view_exports = {};
      __export(reading_view_exports, {
        ACTIVE_ATTR: () => ACTIVE_ATTR,
        CSS: () => CSS6,
        READING: () => READING,
        ReadingView: () => ReadingView,
        VIEW_ATTR: () => VIEW_ATTR,
        createModeStore: () => createModeStore,
        findPreviewBody: () => findPreviewBody
      });
      var import_react3 = __toESM(require("react"), 1);
      
      // src/markdown-card/render.jsx
      var import_react2 = __toESM(require("react"), 1);
      var SAFE_HREF = /^(?:https?:\/\/|mailto:)/i;
      var TABLE_SEP = /^\s*\|?\s*:?-{3,}:?\s*(?:\|\s*:?-{3,}:?\s*)*\|?\s*$/;
      function fileStem(code, fallback = "prompt") {
        const text = String(code ?? "").replace(/\r\n?/g, "\n");
        const match = text.match(/^\s*#{1,6}\s+(.+)$/m);
        const raw = match ? match[1].replace(/[`*_~[\]()]/g, "").trim() : "";
        const cleaned = raw.replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
        return cleaned || fallback;
      }
      function splitTableRow(line) {
        let trimmed = line.trim();
        if (!trimmed.includes("|")) return null;
        if (trimmed.startsWith("|")) trimmed = trimmed.slice(1);
        if (trimmed.endsWith("|")) trimmed = trimmed.slice(0, -1);
        return trimmed.split("|").map((cell) => cell.trim());
      }
      function parseTableHeader(headerLine2, sepLine) {
        if (!headerLine2 || !sepLine || !TABLE_SEP.test(sepLine)) return null;
        const cells = splitTableRow(headerLine2);
        const seps = splitTableRow(sepLine);
        if (!cells || !seps || cells.length === 0 || cells.length !== seps.length) return null;
        const align = seps.map((s) => {
          const left = s.startsWith(":");
          const right = s.endsWith(":");
          if (left && right) return "center";
          if (right) return "right";
          return "left";
        });
        return { cells, align };
      }
      function renderInline(text, keyBase) {
        const str = String(text ?? "");
        const out = [];
        const pattern = /(`[^`\n]+`)|(\*\*[^*\n]+\*\*|__[^_\n]+__)|(~~[^~\n]+~~)|(\*[^*\n]+\*)|(\[[^\]\n]+\]\((?:<[^>\n]+>|[^)\n]+)\))/g;
        let last = 0;
        let match;
        let idx = 0;
        while ((match = pattern.exec(str)) !== null) {
          if (match.index > last) out.push(str.slice(last, match.index));
          const token = match[0];
          const key = `${keyBase}-i${idx++}`;
          if (match[1]) {
            out.push(/* @__PURE__ */ import_react2.default.createElement("code", { key, className: "dshmdc-inline-code" }, token.slice(1, -1)));
          } else if (match[2]) {
            out.push(/* @__PURE__ */ import_react2.default.createElement("strong", { key }, renderInline(token.slice(2, -2), key)));
          } else if (match[3]) {
            out.push(/* @__PURE__ */ import_react2.default.createElement("del", { key }, renderInline(token.slice(2, -2), key)));
          } else if (match[4]) {
            out.push(/* @__PURE__ */ import_react2.default.createElement("em", { key }, renderInline(token.slice(1, -1), key)));
          } else if (match[5]) {
            const splitAt = token.indexOf("](");
            const label = token.slice(1, splitAt);
            const href = token.slice(splitAt + 2, -1).trim().replace(/^<([^>]+)>$/, "$1");
            if (SAFE_HREF.test(href) && !/\s/.test(href)) {
              out.push(
                /* @__PURE__ */ import_react2.default.createElement("a", { key, className: "dshmdc-link", href, target: "_blank", rel: "noopener noreferrer" }, renderInline(label, key))
              );
            } else {
              out.push(token);
            }
          }
          last = match.index + token.length;
        }
        if (last < str.length) out.push(str.slice(last));
        return out;
      }
      var LIST_ITEM_RE = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;
      var FENCE_OPEN_RE = /^(\s*)(`{3,}|~{3,})\s*([^\s`]*)\s*$/;
      var HEADING_RE = /^(#{1,6})\s+(.*)$/;
      var SETEXT_RE = /^ {0,3}(=+|-+)\s*$/;
      var HR_RE = /^\s*(?:[-*_]\s*){3,}$/;
      var QUOTE_RE = /^\s*>\s?(.*)$/;
      function startsSpecialBlock(line, nextLine) {
        if (!line || line.trim() === "") return true;
        if (FENCE_OPEN_RE.test(line)) return true;
        if (HEADING_RE.test(line)) return true;
        if (HR_RE.test(line)) return true;
        if (QUOTE_RE.test(line)) return true;
        if (LIST_ITEM_RE.test(line)) return true;
        if (parseTableHeader(line, nextLine)) return true;
        return false;
      }
      function renderLinesWithBreaks(lines, keyBase) {
        return lines.flatMap((line, i) => [
          i > 0 ? /* @__PURE__ */ import_react2.default.createElement("br", { key: `${keyBase}-br${i}` }) : null,
          ...renderInline(line, `${keyBase}-l${i}`)
        ]);
      }
      function renderList(lines, startIndex, baseIndent, keyBase) {
        const firstMatch = LIST_ITEM_RE.exec(lines[startIndex]);
        const ordered = /^\d+[.)]$/.test(firstMatch[2]);
        const items = [];
        let i = startIndex;
        while (i < lines.length) {
          const match = LIST_ITEM_RE.exec(lines[i]);
          if (!match) break;
          const indent = match[1].replace(/\t/g, "  ").length;
          const isOrdered = /^\d+[.)]$/.test(match[2]);
          if (indent < baseIndent || indent === baseIndent && isOrdered !== ordered) break;
          if (indent > baseIndent) {
            const sub = renderList(lines, i, indent, `${keyBase}-sub${i}`);
            if (items.length > 0) {
              items[items.length - 1].children.push(sub.node);
            } else {
              items.push({ textLines: [], task: null, children: [sub.node] });
            }
            i = sub.nextIndex;
            continue;
          }
          let content = match[3];
          let task = null;
          const taskMatch = /^\[([ xX])\]\s+(.*)$/.exec(content);
          if (taskMatch) {
            task = taskMatch[1].toLowerCase() === "x";
            content = taskMatch[2];
          }
          const textLines = [content];
          i += 1;
          while (i < lines.length) {
            const next = lines[i];
            if (next.trim() === "") break;
            if (LIST_ITEM_RE.test(next) || FENCE_OPEN_RE.test(next) || HEADING_RE.test(next) || HR_RE.test(next) || QUOTE_RE.test(next)) break;
            const nextIndent = next.match(/^\s*/)[0].replace(/\t/g, "  ").length;
            if (nextIndent > baseIndent) {
              textLines.push(next.trim());
              i += 1;
            } else {
              break;
            }
          }
          items.push({ textLines, task, children: [] });
        }
        const Tag = ordered ? "ol" : "ul";
        const hasTask = items.some((it) => it.task !== null);
        const node = /* @__PURE__ */ import_react2.default.createElement(Tag, { key: keyBase, className: hasTask ? "dshmdc-list dshmdc-task-list" : "dshmdc-list" }, items.map((item, idx) => /* @__PURE__ */ import_react2.default.createElement("li", { key: `${keyBase}-li${idx}`, className: item.task !== null ? "dshmdc-task-item" : void 0 }, item.task !== null ? /* @__PURE__ */ import_react2.default.createElement("span", { className: "dshmdc-check", "data-checked": item.task ? "true" : "false", "aria-hidden": "true" }, item.task ? "✓" : "") : null, /* @__PURE__ */ import_react2.default.createElement("span", { className: "dshmdc-li-body" }, renderLinesWithBreaks(item.textLines, `${keyBase}-li${idx}`), item.children))));
        return { node, nextIndex: i };
      }
      function renderMarkdownBlocks(code, keyPrefix = "md") {
        const lines = String(code ?? "").replace(/\r\n?/g, "\n").split("\n");
        const blocks = [];
        let i = 0;
        while (i < lines.length) {
          const line = lines[i];
          const key = `${keyPrefix}-b${i}`;
          if (line.trim() === "") {
            i += 1;
            continue;
          }
          const fence = FENCE_OPEN_RE.exec(line);
          if (fence) {
            const markerChar = fence[2][0];
            const markerLen = fence[2].length;
            const lang = fence[3];
            const closeRe = new RegExp(`^\\s*${markerChar}{${markerLen},}\\s*$`);
            const body = [];
            i += 1;
            while (i < lines.length && !closeRe.test(lines[i])) {
              body.push(lines[i++]);
            }
            if (i < lines.length) i += 1;
            blocks.push(
              /* @__PURE__ */ import_react2.default.createElement("div", { key, className: "dshmdc-subcode" }, lang ? /* @__PURE__ */ import_react2.default.createElement("div", { className: "dshmdc-subcode-lang" }, lang) : null, /* @__PURE__ */ import_react2.default.createElement("pre", { tabIndex: 0 }, /* @__PURE__ */ import_react2.default.createElement("code", null, body.join("\n"))))
            );
            continue;
          }
          const heading = HEADING_RE.exec(line);
          if (heading) {
            const level = heading[1].length;
            const Tag = `h${Math.min(6, level)}`;
            blocks.push(
              /* @__PURE__ */ import_react2.default.createElement(Tag, { key, className: `dshmdc-h dshmdc-h${level}` }, renderInline(heading[2].replace(/\s+#+\s*$/, ""), key))
            );
            i += 1;
            continue;
          }
          if (HR_RE.test(line)) {
            blocks.push(/* @__PURE__ */ import_react2.default.createElement("hr", { key, className: "dshmdc-hr" }));
            i += 1;
            continue;
          }
          if (QUOTE_RE.test(line)) {
            const quoted = [];
            while (i < lines.length && QUOTE_RE.test(lines[i])) {
              quoted.push(QUOTE_RE.exec(lines[i])[1]);
              i += 1;
            }
            blocks.push(
              /* @__PURE__ */ import_react2.default.createElement("blockquote", { key, className: "dshmdc-quote" }, renderMarkdownBlocks(quoted.join("\n"), `${key}-q`))
            );
            continue;
          }
          const listMatch = LIST_ITEM_RE.exec(line);
          if (listMatch) {
            const baseIndent = listMatch[1].replace(/\t/g, "  ").length;
            const res = renderList(lines, i, baseIndent, key);
            blocks.push(res.node);
            i = res.nextIndex;
            continue;
          }
          const tableHeader = parseTableHeader(line, lines[i + 1]);
          if (tableHeader) {
            const rows = [];
            i += 2;
            while (i < lines.length && lines[i].trim() !== "" && lines[i].includes("|") && !startsSpecialBlock(lines[i], lines[i + 1])) {
              const cells = splitTableRow(lines[i]);
              if (cells) rows.push(cells);
              i += 1;
            }
            blocks.push(
              /* @__PURE__ */ import_react2.default.createElement("div", { key, className: "dshmdc-table-wrap", tabIndex: 0 }, /* @__PURE__ */ import_react2.default.createElement("table", { className: "dshmdc-table" }, /* @__PURE__ */ import_react2.default.createElement("thead", null, /* @__PURE__ */ import_react2.default.createElement("tr", null, tableHeader.cells.map((cell, c) => /* @__PURE__ */ import_react2.default.createElement("th", { key: c, scope: "col", style: { textAlign: tableHeader.align[c] } }, renderInline(cell, `${key}-th${c}`))))), /* @__PURE__ */ import_react2.default.createElement("tbody", null, rows.map((row, r) => /* @__PURE__ */ import_react2.default.createElement("tr", { key: r }, tableHeader.cells.map((_, c) => /* @__PURE__ */ import_react2.default.createElement("td", { key: c, style: { textAlign: tableHeader.align[c] } }, renderInline(row[c] ?? "", `${key}-td${r}-${c}`))))))))
            );
            continue;
          }
          const setext = SETEXT_RE.exec(lines[i + 1] ?? "");
          if (setext) {
            const level = setext[1][0] === "=" ? 1 : 2;
            const Tag = `h${level}`;
            blocks.push(
              /* @__PURE__ */ import_react2.default.createElement(Tag, { key, className: `dshmdc-h dshmdc-h${level}` }, renderInline(line.trim(), key))
            );
            i += 2;
            continue;
          }
          const para = [];
          while (i < lines.length && !startsSpecialBlock(lines[i], lines[i + 1])) {
            para.push(lines[i++]);
            if (para.length > 0 && SETEXT_RE.test(lines[i + 1] ?? "") && lines[i]?.trim()) break;
          }
          if (para.length > 0) {
            blocks.push(/* @__PURE__ */ import_react2.default.createElement("p", { key, className: "dshmdc-p" }, renderLinesWithBreaks(para, key)));
          } else {
            i += 1;
          }
        }
        return blocks;
      }
      function MarkdownDocument({ code }) {
        const blocks = import_react2.default.useMemo(() => renderMarkdownBlocks(code), [code]);
        return /* @__PURE__ */ import_react2.default.createElement("div", { className: "dshmdc-doc" }, blocks);
      }
      
      // src/reading-view.jsx
      var VIEW_ATTR = "data-dshrd-view";
      var ACTIVE_ATTR = "data-dshrd-active";
      var PREVIEW_BODY = "[data-textpreview-body]";
      var READING = {
        markdown: { readingByDefault: true, overlay: "raw" },
        text: { readingByDefault: false, overlay: "formatted" }
      };
      function createModeStore() {
        const flipped = /* @__PURE__ */ new Set();
        const listeners = /* @__PURE__ */ new Set();
        const emit = () => {
          for (const fn of listeners) fn();
        };
        return {
          isFlipped: (tabId) => flipped.has(tabId),
          toggle(tabId) {
            if (flipped.has(tabId)) flipped.delete(tabId);
            else flipped.add(tabId);
            emit();
          },
          forget(tabId) {
            if (flipped.delete(tabId)) emit();
          },
          subscribe(fn) {
            listeners.add(fn);
            return () => listeners.delete(fn);
          }
        };
      }
      function findPreviewBody(node) {
        for (let cur = node?.parentElement; cur; cur = cur.parentElement) {
          if (cur.matches?.(PREVIEW_BODY)) return null;
          const body = cur.querySelector?.(PREVIEW_BODY);
          if (body) return body;
        }
        return null;
      }
      function ReadingView({ overlay, text }) {
        if (overlay === "raw") {
          return /* @__PURE__ */ import_react3.default.createElement("pre", { className: "dshrd-view dshrd-raw", "data-dshrd-view": "raw" }, text);
        }
        return /* @__PURE__ */ import_react3.default.createElement("div", { className: "dshrd-view dshrd-read", "data-dshrd-view": "formatted" }, /* @__PURE__ */ import_react3.default.createElement(MarkdownDocument, { code: text }));
      }
      var CSS6 = `
      ${PREVIEW_BODY}[${ACTIVE_ATTR}] [data-document-markdown],
      ${PREVIEW_BODY}[${ACTIVE_ATTR}] [data-textpreview-plain]{display:none !important}
      .dshrd-view{box-sizing:border-box;min-width:0;margin:0;color:var(--dsw-alias-label-primary,#1f2329)}
      .dshrd-raw{padding:10px 16px;font:12px/20px var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,Consolas,monospace);white-space:pre-wrap;word-break:normal;overflow-wrap:anywhere;tab-size:4}
      .dshrd-read{
        --dshmdc-fg:var(--dsw-alias-label-primary,#1f2329);
        --dshmdc-muted:var(--dsw-alias-label-secondary,#5a6270);
        --dshmdc-border:var(--dsw-alias-border-l2,rgba(15,23,42,.12));
        --dshmdc-bg:var(--dsw-alias-bg-layer-1,#ffffff);
        --dshmdc-head-bg:var(--dsw-alias-bg-layer-2,#f6f8fa);
        --dshmdc-code-bg:var(--dsw-alias-bg-layer-2,rgba(15,23,42,.055));
        --dshmdc-hover:var(--dsw-alias-interactive-bg-hover,rgba(38,49,72,.07));
        --dshmdc-accent:var(--dsw-alias-state-business-primary,#3d7be0);
        --dshmdc-accent-soft:rgba(61,123,224,.12);
        padding:10px 16px 24px;
        font-family:var(--dsw-font-family,-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Segoe UI",sans-serif);
        word-break:keep-all;
        overflow-wrap:break-word;
      }
      `;
      
      // src/file-actions.jsx
      var NS6 = "dsh-file-actions";
      var ACTION_SLOT = "sidebar.right.tab.document.action";
      var SERVICES2 = ["remote.workspaceFiles"];
      var VIEWER = "@deepseek-ai/dsh-client-ui-sidebar-documentpreview";
      var VIEWERS = {
        text: `${VIEWER}/text`,
        markdown: `${VIEWER}/markdown`,
        code: `${VIEWER}/code`,
        excel: `${VIEWER}/excel`,
        html: `${VIEWER}/html`
      };
      var VIEWER_KEYS = Object.values(VIEWERS);
      var TEXT_BYTE_EXTENSIONS = /* @__PURE__ */ new Set(["csv", "tsv", "html", "htm"]);
      var FEEDBACK_MS3 = 1800;
      var FILE_ADDRESS_PREFIX = "dsh-resource://file/";
      var MIME_BY_EXTENSION = {
        txt: "text/plain",
        log: "text/plain",
        text: "text/plain",
        md: "text/markdown",
        markdown: "text/markdown",
        csv: "text/csv",
        tsv: "text/tab-separated-values",
        html: "text/html",
        htm: "text/html",
        css: "text/css",
        xml: "application/xml",
        svg: "image/svg+xml",
        json: "application/json",
        js: "text/javascript",
        mjs: "text/javascript",
        cjs: "text/javascript",
        yaml: "application/yaml",
        yml: "application/yaml"
      };
      var ko7 = {
        group: "파일 도구",
        reading: "읽기 모드",
        readingOnTitle: "원문(Raw)으로 봐요",
        readingOffTitle: "서식을 적용한 읽기 모드로 봐요",
        copy: "파일 내용 전체 복사",
        copyTitle: "파일 내용을 모두 복사해요",
        download: "파일 다운로드",
        downloadTitle: "{name} 파일로 저장해요",
        copiedStatus: "파일 내용을 모두 복사했어요.",
        copyFailedStatus: "파일 내용을 복사하지 못했어요.",
        notTextStatus: "글자로 읽을 수 없는 파일이라 복사하지 못했어요.",
        downloadedStatus: "{name} 파일을 저장했어요.",
        downloadFailedStatus: "파일을 저장하지 못했어요."
      };
      var en7 = {
        group: "File tools",
        reading: "Reading view",
        readingOnTitle: "Show the raw source",
        readingOffTitle: "Show a formatted reading view",
        copy: "Copy entire file",
        copyTitle: "Copy the whole file content",
        download: "Download file",
        downloadTitle: "Save as {name}",
        copiedStatus: "Copied the whole file.",
        copyFailedStatus: "Could not copy the file.",
        notTextStatus: "This file is not text, so it could not be copied.",
        downloadedStatus: "Saved {name}.",
        downloadFailedStatus: "Could not save the file."
      };
      var zh7 = {
        group: "文件工具",
        reading: "阅读模式",
        readingOnTitle: "查看原始源码",
        readingOffTitle: "切换到排版阅读模式",
        copy: "复制整个文件",
        copyTitle: "复制全部文件内容",
        download: "下载文件",
        downloadTitle: "保存为 {name}",
        copiedStatus: "已复制全部文件内容。",
        copyFailedStatus: "未能复制文件。",
        notTextStatus: "此文件不是纯文本，无法复制。",
        downloadedStatus: "已保存 {name}。",
        downloadFailedStatus: "未能保存文件。"
      };
      var ja7 = {
        group: "ファイルツール",
        reading: "リーダー表示",
        readingOnTitle: "元のソース（Raw）を表示",
        readingOffTitle: "整形済みリーダー表示に切り替え",
        copy: "ファイル全体をコピー",
        copyTitle: "ファイルの内容をすべてコピーします",
        download: "ファイルをダウンロード",
        downloadTitle: "{name} として保存",
        copiedStatus: "ファイル全体をコピーしました。",
        copyFailedStatus: "ファイルをコピーできませんでした。",
        notTextStatus: "テキストファイルではないためコピーできません。",
        downloadedStatus: "{name} を保存しました。",
        downloadFailedStatus: "ファイルを保存できませんでした。"
      };
      var es7 = {
        group: "Herramientas de archivo",
        reading: "Vista de lectura",
        readingOnTitle: "Ver código fuente sin formato",
        readingOffTitle: "Ver con formato de lectura",
        copy: "Copiar archivo completo",
        copyTitle: "Copiar todo el contenido del archivo",
        download: "Descargar archivo",
        downloadTitle: "Guardar como {name}",
        copiedStatus: "Contenido completo copiado.",
        copyFailedStatus: "No se pudo copiar el archivo.",
        notTextStatus: "Este archivo no es de texto y no se pudo copiar.",
        downloadedStatus: "Se guardó {name}.",
        downloadFailedStatus: "No se pudo guardar el archivo."
      };
      var fr7 = {
        group: "Outils de fichier",
        reading: "Mode lecture",
        readingOnTitle: "Afficher la source brute",
        readingOffTitle: "Afficher la vue mise en forme",
        copy: "Copier tout le fichier",
        copyTitle: "Copier tout le contenu du fichier",
        download: "Télécharger le fichier",
        downloadTitle: "Enregistrer sous {name}",
        copiedStatus: "Tout le fichier a été copié.",
        copyFailedStatus: "Impossible de copier le fichier.",
        notTextStatus: "Ce fichier n’est pas du texte et ne peut pas être copié.",
        downloadedStatus: "{name} enregistré.",
        downloadFailedStatus: "Impossible d’enregistrer le fichier."
      };
      var de7 = {
        group: "Datei-Werkzeuge",
        reading: "Leseansicht",
        readingOnTitle: "Rohtext anzeigen",
        readingOffTitle: "Formatierte Leseansicht anzeigen",
        copy: "Gesamte Datei kopieren",
        copyTitle: "Gesamten Dateiinhalt kopieren",
        download: "Datei herunterladen",
        downloadTitle: "Speichern als {name}",
        copiedStatus: "Gesamte Datei kopiert.",
        copyFailedStatus: "Datei konnte nicht kopiert werden.",
        notTextStatus: "Diese Datei ist keine Textdatei und konnte nicht kopiert werden.",
        downloadedStatus: "{name} gespeichert.",
        downloadFailedStatus: "Datei konnte nicht gespeichert werden."
      };
      var ru7 = {
        group: "Инструменты файла",
        reading: "Режим чтения",
        readingOnTitle: "Показать исходный текст",
        readingOffTitle: "Показать форматированный вид",
        copy: "Копировать весь файл",
        copyTitle: "Копировать всё содержимое файла",
        download: "Скачать файл",
        downloadTitle: "Сохранить как {name}",
        copiedStatus: "Файл скопирован полностью.",
        copyFailedStatus: "Не удалось скопировать файл.",
        notTextStatus: "Файл не является текстовым, копирование недоступно.",
        downloadedStatus: "Файл {name} сохранён.",
        downloadFailedStatus: "Не удалось сохранить файл."
      };
      var pt7 = {
        group: "Ferramentas de arquivo",
        reading: "Modo de leitura",
        readingOnTitle: "Mostrar fonte original",
        readingOffTitle: "Mostrar visualização formatada",
        copy: "Copiar arquivo inteiro",
        copyTitle: "Copiar todo o conteúdo do arquivo",
        download: "Baixar arquivo",
        downloadTitle: "Salvar como {name}",
        copiedStatus: "Arquivo inteiro copiado.",
        copyFailedStatus: "Não foi possível copiar o arquivo.",
        notTextStatus: "Este arquivo não é de texto e não pôde ser copiado.",
        downloadedStatus: "{name} salvo.",
        downloadFailedStatus: "Não foi possível salvar o arquivo."
      };
      var dictionaries7 = { ko: ko7, en: en7, zh: zh7, ja: ja7, es: es7, fr: fr7, de: de7, ru: ru7, pt: pt7 };
      var fill5 = (template, params) => String(template).replace(/\{(\w+)\}/g, (m, k) => params && k in params ? String(params[k]) : m);
      function wrapT5(rawT, doc) {
        const lang = String(doc?.documentElement?.lang || "ko").trim().toLowerCase().split(/[-_]/)[0];
        const fallback = dictionaries7[lang] ?? en7;
        return (key, params) => {
          let value;
          try {
            value = typeof rawT === "function" ? rawT(key, params) : void 0;
          } catch {
            value = void 0;
          }
          if (typeof value === "string" && value !== "" && value !== key && !value.endsWith(`.${key}`)) return fill5(value, params);
          return fill5(fallback[key] ?? en7[key] ?? key, params);
        };
      }
      function parseSessionFile(address) {
        const value = String(address ?? "");
        if (!value.startsWith(FILE_ADDRESS_PREFIX)) return null;
        const end = value.search(/[?#]/);
        const [scope, id, ...segments] = value.slice(FILE_ADDRESS_PREFIX.length, end === -1 ? void 0 : end).split("/");
        if (scope !== "session" || !id || segments.length === 0) return null;
        try {
          const path = segments.map(decodeURIComponent).join("/");
          return path ? { sessionId: decodeURIComponent(id), path } : null;
        } catch {
          return null;
        }
      }
      function baseNameOf(path) {
        const parts = String(path ?? "").split(/[\\/]/).filter(Boolean);
        return parts.at(-1) || "file.txt";
      }
      function extensionOf(name) {
        const base = baseNameOf(name);
        const dot = base.lastIndexOf(".");
        return dot > 0 ? base.slice(dot + 1).toLowerCase() : "";
      }
      function mimeTypeOf(name) {
        const type = MIME_BY_EXTENSION[extensionOf(name)] ?? "text/plain";
        return type.startsWith("text/") || type.endsWith("json") || type.endsWith("xml") ? `${type};charset=utf-8` : type;
      }
      function supportsContent(content, path) {
        if (content?.kind === "text") return true;
        if (content?.kind === "bytes") return TEXT_BYTE_EXTENSIONS.has(extensionOf(path));
        return false;
      }
      function decodeUtf8(bytes, Decoder = globalThis.TextDecoder) {
        return new Decoder("utf-8", { fatal: true }).decode(bytes);
      }
      var FileActionError = class extends Error {
        constructor(code) {
          super(code);
          this.code = code;
        }
      };
      async function loadFileBytes({ content, file, read, signal }) {
        if (content?.kind === "bytes") return content.data;
        if (typeof read === "function" && file) {
          const result = await read(file.sessionId, file.path, signal);
          if (result?.ok && result.value?.data && result.value.eof !== false) return result.value.data;
          if (content?.kind === "text" && content.eof) return null;
          throw new FileActionError(result?.ok ? "incomplete" : "read");
        }
        if (content?.kind === "text" && content.eof) return null;
        throw new FileActionError("incomplete");
      }
      async function loadFileText({ content, file, read, signal, Decoder }) {
        if (content?.kind === "text" && content.eof) return content.text;
        const bytes = await loadFileBytes({ content, file, read, signal });
        if (bytes === null) return content.text;
        try {
          return decodeUtf8(bytes, Decoder);
        } catch {
          throw new FileActionError("notText");
        }
      }
      async function saveFile({ content, file, read, signal, win }) {
        const name = baseNameOf(file?.path);
        const bytes = await loadFileBytes({ content, file, read, signal });
        const data = bytes ?? String(content?.text ?? "");
        return { name, ok: downloadData(data, name, mimeTypeOf(name), win) };
      }
      var CSS7 = `
      .dshfa-group{position:relative;display:inline-flex;flex:none;align-items:center;gap:4px}
      .dshfa-btn{display:inline-flex;flex:none;align-items:center;justify-content:center;box-sizing:border-box;width:28px;height:28px;margin:0;padding:6px;border:none;border-radius:var(--dsw-radius-sm,6px);background:transparent;color:var(--dsw-alias-label-secondary,#5a6270);line-height:1;cursor:pointer}
      .dshfa-btn svg{display:block;flex:none;width:15px;height:15px;pointer-events:none}
      .dshfa-btn svg>g{transform-box:view-box;transform-origin:50% 50%}
      .dshfa-btn svg[data-icon="copy"]>g{transform:scale(.9);stroke-width:2.222}
      .dshfa-btn svg[data-icon="download"]>g{transform:translateY(-1.6px) scale(1.1);stroke-width:1.818}
      @media (hover:hover){.dshfa-btn:hover{color:var(--dsw-alias-label-primary,#1f2329);background:var(--dsw-alias-interactive-bg-hover,rgba(38,49,72,.08))}}
      .dshfa-btn:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3d7be0));outline-offset:-2px}
      .dshfa-btn[data-state="done"]{color:var(--dsw-alias-state-business-primary,#3d7be0)}
      .dshfa-btn[data-state="error"]{color:var(--dsw-alias-state-error-primary,#c9372c)}
      .dshfa-btn[aria-busy="true"]{cursor:progress;opacity:.6}
      .dshfa-btn[aria-pressed="true"]{color:var(--dsw-alias-label-primary,#1f2329);background:var(--dsw-alias-interactive-bg-hover,rgba(38,49,72,.08))}
      .dshfa-live{position:absolute;width:1px;height:1px;margin:-1px;padding:0;border:0;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap}
      @media (pointer:coarse){.dshfa-btn{width:44px;height:44px;padding:14.5px}}
      `;
      var svgProps = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", focusable: "false" };
      function IconCopy() {
        return /* @__PURE__ */ import_react4.default.createElement("svg", { ...svgProps, "data-icon": "copy" }, /* @__PURE__ */ import_react4.default.createElement("g", null, /* @__PURE__ */ import_react4.default.createElement("rect", { width: "14", height: "14", x: "8", y: "8", rx: "2", ry: "2" }), /* @__PURE__ */ import_react4.default.createElement("path", { d: "M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" })));
      }
      function IconDownload() {
        return /* @__PURE__ */ import_react4.default.createElement("svg", { ...svgProps, "data-icon": "download" }, /* @__PURE__ */ import_react4.default.createElement("g", null, /* @__PURE__ */ import_react4.default.createElement("path", { d: "M12 15V3" }), /* @__PURE__ */ import_react4.default.createElement("path", { d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" }), /* @__PURE__ */ import_react4.default.createElement("path", { d: "m7 10 5 5 5-5" })));
      }
      function IconEye() {
        return /* @__PURE__ */ import_react4.default.createElement("svg", { ...svgProps, "data-icon": "eye" }, /* @__PURE__ */ import_react4.default.createElement("g", null, /* @__PURE__ */ import_react4.default.createElement("path", { d: "M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" }), /* @__PURE__ */ import_react4.default.createElement("circle", { cx: "12", cy: "12", r: "3" })));
      }
      function IconCheck() {
        return /* @__PURE__ */ import_react4.default.createElement("svg", { ...svgProps }, /* @__PURE__ */ import_react4.default.createElement("path", { d: "M20 6 9 17l-5-5" }));
      }
      function IconX() {
        return /* @__PURE__ */ import_react4.default.createElement("svg", { ...svgProps }, /* @__PURE__ */ import_react4.default.createElement("path", { d: "M18 6 6 18" }), /* @__PURE__ */ import_react4.default.createElement("path", { d: "m6 6 12 12" }));
      }
      function stateIcon(state, Idle) {
        if (state === "done") return /* @__PURE__ */ import_react4.default.createElement(IconCheck, null);
        if (state === "error") return /* @__PURE__ */ import_react4.default.createElement(IconX, null);
        return /* @__PURE__ */ import_react4.default.createElement(Idle, null);
      }
      var NO_MODES = { isFlipped: () => false, toggle() {
      }, subscribe: () => () => {
      } };
      function createFileActions({ getRead, win, viewer, modes = NO_MODES }) {
        const reading = READING[viewer] ?? null;
        return function FileActions({ content, useTabInfo, t: rawT }) {
          const tab = typeof useTabInfo === "function" ? useTabInfo()?.tab : void 0;
          const [copyState, setCopyState] = (0, import_react4.useState)("idle");
          const [saveState, setSaveState] = (0, import_react4.useState)("idle");
          const [status, setStatus] = (0, import_react4.useState)("");
          const [body, setBody] = (0, import_react4.useState)(null);
          const rootRef = (0, import_react4.useRef)(null);
          const timers = (0, import_react4.useRef)({});
          const flipped = (0, import_react4.useSyncExternalStore)(modes.subscribe, () => modes.isFlipped(tab?.id));
          const overlayOn = !!reading && flipped && content?.kind === "text";
          (0, import_react4.useEffect)(() => () => {
            for (const id of Object.values(timers.current)) win.clearTimeout(id);
          }, []);
          (0, import_react4.useEffect)(() => {
            if (!reading) return;
            const next = findPreviewBody(rootRef.current);
            setBody((prev) => prev === next ? prev : next);
          });
          (0, import_react4.useEffect)(() => {
            if (!body || !overlayOn) return void 0;
            body.setAttribute(ACTIVE_ATTR, "");
            return () => body.removeAttribute(ACTIVE_ATTR);
          }, [body, overlayOn]);
          const file = parseSessionFile(tab?.contentId);
          if (!file || !supportsContent(content, file.path)) return null;
          const t = wrapT5(rawT, win.document);
          const name = baseNameOf(file.path);
          const announce = (message) => {
            setStatus("");
            if (timers.current.status) win.clearTimeout(timers.current.status);
            timers.current.status = win.setTimeout(() => setStatus(message), 20);
          };
          const flash = (key, setState, state) => {
            setState(state);
            if (timers.current[key]) win.clearTimeout(timers.current[key]);
            timers.current[key] = state === "busy" ? 0 : win.setTimeout(() => setState("idle"), FEEDBACK_MS3);
          };
          const onCopy = async (event) => {
            event.preventDefault();
            event.stopPropagation();
            if (copyState === "busy") return;
            flash("copy", setCopyState, "busy");
            let message;
            try {
              const text = await loadFileText({ content, file, read: getRead(), signal: tab?.signal });
              const ok = await copyText(text, win);
              message = t(ok ? "copiedStatus" : "copyFailedStatus");
              flash("copy", setCopyState, ok ? "done" : "error");
            } catch (error) {
              message = t(error?.code === "notText" ? "notTextStatus" : "copyFailedStatus");
              flash("copy", setCopyState, "error");
            }
            announce(message);
          };
          const onDownload = async (event) => {
            event.preventDefault();
            event.stopPropagation();
            if (saveState === "busy") return;
            flash("save", setSaveState, "busy");
            let ok = false;
            try {
              ok = (await saveFile({ content, file, read: getRead(), signal: tab?.signal, win })).ok;
            } catch {
              ok = false;
            }
            flash("save", setSaveState, ok ? "done" : "error");
            announce(t(ok ? "downloadedStatus" : "downloadFailedStatus", { name }));
          };
          const visual = (state) => state === "idle" || state === "busy" ? void 0 : state;
          const readingOn = reading ? reading.readingByDefault !== flipped : false;
          return /* @__PURE__ */ import_react4.default.createElement("span", { ref: rootRef, className: "dshfa-group", role: "group", "aria-label": t("group"), "data-dsh-file-actions": "" }, reading && content?.kind === "text" ? /* @__PURE__ */ import_react4.default.createElement(
            "button",
            {
              type: "button",
              className: "dshfa-btn",
              "data-action": "reading",
              "aria-pressed": readingOn ? "true" : "false",
              "aria-label": t("reading"),
              title: t(readingOn ? "readingOnTitle" : "readingOffTitle"),
              onClick: (event) => {
                event.preventDefault();
                event.stopPropagation();
                if (tab?.id !== void 0) modes.toggle(tab.id);
              }
            },
            /* @__PURE__ */ import_react4.default.createElement(IconEye, null)
          ) : null, /* @__PURE__ */ import_react4.default.createElement(
            "button",
            {
              type: "button",
              className: "dshfa-btn",
              "data-action": "copy",
              "data-state": visual(copyState),
              "aria-busy": copyState === "busy" ? "true" : void 0,
              "aria-label": t("copy"),
              title: t("copyTitle"),
              onClick: onCopy
            },
            stateIcon(copyState, IconCopy)
          ), /* @__PURE__ */ import_react4.default.createElement(
            "button",
            {
              type: "button",
              className: "dshfa-btn",
              "data-action": "download",
              "data-state": visual(saveState),
              "aria-busy": saveState === "busy" ? "true" : void 0,
              "aria-label": t("download"),
              title: t("downloadTitle", { name }),
              onClick: onDownload
            },
            stateIcon(saveState, IconDownload)
          ), /* @__PURE__ */ import_react4.default.createElement("span", { className: "dshfa-live", role: "status", "aria-live": "polite" }, status), overlayOn && body ? (0, import_react_dom.createPortal)(/* @__PURE__ */ import_react4.default.createElement(ReadingView, { overlay: reading.overlay, text: content.text }), body) : null);
        };
      }
      
      // src/mermaid/theme.js
      var TOKENS = {
        surface: ["--dsw-alias-markdown-code-block", "rgb(249, 250, 251)", "rgb(27, 27, 28)"],
        base: ["--dsw-alias-bg-base", "rgb(255, 255, 255)", "rgb(21, 21, 23)"],
        layer: ["--dsw-alias-bg-layer-1", "rgb(255, 255, 255)", "rgb(35, 35, 36)"],
        text: ["--dsw-alias-label-primary", "rgb(15, 17, 21)", "rgb(249, 250, 251)"],
        muted: ["--dsw-alias-label-secondary", "rgb(97, 102, 107)", "rgb(207, 211, 214)"],
        faint: ["--dsw-alias-label-tertiary", "rgb(129, 133, 140)", "rgb(173, 178, 184)"],
        border: ["--dsw-alias-border-l2", "rgba(0, 0, 0, 0.1)", "rgba(255, 255, 255, 0.12)"],
        accent: ["--dsw-alias-state-business-primary", "rgb(65, 118, 230)", "rgb(122, 170, 255)"],
        tint: ["--dsw-alias-state-business-tertiary", "rgb(228, 237, 253)", "rgb(52, 65, 91)"],
        error: ["--dsw-alias-state-error-primary", "rgb(236, 19, 19)", "rgb(242, 90, 90)"]
      };
      var FALLBACK_FONT = '-apple-system, BlinkMacSystemFont, "Pretendard", "Apple SD Gothic Neo", "Segoe UI", sans-serif';
      function parseColor(text) {
        const value = String(text ?? "").trim();
        let m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value);
        if (m) {
          const hex = m[1].length === 3 ? m[1].replace(/./g, (c) => c + c) : m[1];
          return { r: parseInt(hex.slice(0, 2), 16), g: parseInt(hex.slice(2, 4), 16), b: parseInt(hex.slice(4, 6), 16), a: 1 };
        }
        m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/i.exec(value);
        if (!m) return null;
        let a = m[4] === void 0 ? 1 : m[4].endsWith("%") ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
        if (!Number.isFinite(a)) a = 1;
        return { r: +m[1], g: +m[2], b: +m[3], a: Math.max(0, Math.min(1, a)) };
      }
      var hex2 = (n) => Math.round(Math.max(0, Math.min(255, n))).toString(16).padStart(2, "0");
      var toHex = ({ r, g, b }) => `#${hex2(r)}${hex2(g)}${hex2(b)}`;
      function over(color, background) {
        const a = color.a;
        return { r: color.r * a + background.r * (1 - a), g: color.g * a + background.g * (1 - a), b: color.b * a + background.b * (1 - a), a: 1 };
      }
      function mix(a, b, t) {
        return { r: a.r + (b.r - a.r) * t, g: a.g + (b.g - a.g) * t, b: a.b + (b.b - a.b) * t, a: 1 };
      }
      function readPalette(read, dark, font) {
        const raw = {};
        for (const [key, [name, light, darkValue]] of Object.entries(TOKENS)) {
          raw[key] = parseColor(read(name)) ?? parseColor(dark ? darkValue : light);
        }
        const surface = over(raw.surface, dark ? parseColor(TOKENS.base[2]) : parseColor(TOKENS.base[1]));
        const solid = (key) => toHex(over(raw[key], surface));
        return {
          dark,
          font: font && font.trim() ? font : FALLBACK_FONT,
          surface: toHex(surface),
          layer: solid("layer"),
          text: solid("text"),
          muted: solid("muted"),
          faint: solid("faint"),
          border: solid("border"),
          accent: solid("accent"),
          tint: solid("tint"),
          error: solid("error"),
          // 노드 바탕: 강조색을 바탕에 아주 조금 섞어 카드처럼 떠 보이게 한다.
          node: toHex(mix(over(raw.tint, surface), over(raw.layer, surface), dark ? 0.35 : 0.45)),
          // 묶음(subgraph) 바탕: 노드보다 한 단계 옅게.
          cluster: toHex(mix(surface, over(raw.text, surface), dark ? 0.04 : 0.025)),
          line: toHex(mix(over(raw.faint, surface), over(raw.muted, surface), 0.35))
        };
      }
      var paletteKey = (p) => [p.dark ? "d" : "l", p.surface, p.node, p.text, p.accent, p.line, p.font].join("|");
      var SECURE_KEYS = [
        "secure",
        "securityLevel",
        "startOnLoad",
        "maxTextSize",
        "maxEdges",
        "suppressErrorRendering",
        "htmlLabels",
        "dompurifyConfig",
        "theme",
        "themeVariables",
        "themeCSS",
        "darkMode",
        "fontFamily",
        "altFontFamily"
      ];
      var MAX_TEXT = 5e4;
      var MAX_EDGES = 500;
      function themeCss(p) {
        return [
          ".node rect.basic, .node rect.label-container { rx: 8px; ry: 8px; }",
          ".cluster rect { rx: 12px; ry: 12px; }",
          ".cluster-label, .cluster-label span, .cluster-label p { font-weight: 600; }",
          `.edgeLabel, .edgeLabel p, .edgeLabel span { color: ${p.muted}; }`,
          ".flowchart-link { stroke-width: 1.4px; }",
          // 원형 차트 조각 글자는 조각 색 위에 놓이므로 진하게.
          ".pieCircle { stroke-linejoin: round; }",
          `.slice { fill: ${p.dark ? "#f9fafb" : "#0f1115"}; font-weight: 600; }`
        ].join("\n");
      }
      var CATEGORICAL = {
        light: ["#7ea6f2", "#5fbfae", "#f2bd5e", "#ae97ec", "#f29a88", "#8cc77a", "#ec9cc4", "#9aa7bc", "#6cc0e0", "#c4be6a", "#8f96e6", "#d3a881"],
        dark: ["#3d63b0", "#2f8175", "#9c6f22", "#6b58ab", "#a8553f", "#4f8541", "#9c5079", "#5a667c", "#2e7a99", "#7a7533", "#5057a6", "#83603f"]
      };
      function categorical(p) {
        const colors = p.dark ? CATEGORICAL.dark : CATEGORICAL.light;
        const label = p.dark ? "#f9fafb" : "#0f1115";
        const vars = {};
        colors.forEach((c, i) => {
          vars[`pie${i + 1}`] = c;
          vars[`cScale${i}`] = c;
          vars[`cScaleLabel${i}`] = label;
          vars[`cScalePeer${i}`] = c;
          if (i < 8) {
            vars[`git${i}`] = c;
            vars[`gitBranchLabel${i}`] = label;
            vars[`fillType${i}`] = c;
          }
        });
        return vars;
      }
      function mermaidConfig(p) {
        const fontSize = "14px";
        return {
          startOnLoad: false,
          securityLevel: "strict",
          suppressErrorRendering: true,
          maxTextSize: MAX_TEXT,
          maxEdges: MAX_EDGES,
          secure: SECURE_KEYS,
          deterministicIds: false,
          theme: "base",
          look: "neo",
          darkMode: p.dark,
          fontFamily: p.font,
          htmlLabels: true,
          themeCSS: themeCss(p),
          themeVariables: {
            darkMode: p.dark,
            background: p.surface,
            fontFamily: p.font,
            fontSize,
            dropShadow: "none",
            useGradient: false,
            radius: 8,
            strokeWidth: 1.25,
            primaryColor: p.node,
            primaryTextColor: p.text,
            primaryBorderColor: p.accent,
            secondaryColor: p.cluster,
            secondaryTextColor: p.text,
            secondaryBorderColor: p.border,
            tertiaryColor: p.layer,
            tertiaryTextColor: p.text,
            tertiaryBorderColor: p.border,
            mainBkg: p.node,
            nodeBkg: p.node,
            nodeBorder: p.accent,
            nodeTextColor: p.text,
            textColor: p.text,
            titleColor: p.text,
            lineColor: p.line,
            arrowheadColor: p.line,
            defaultLinkColor: p.line,
            edgeLabelBackground: p.surface,
            clusterBkg: p.cluster,
            clusterBorder: p.border,
            noteBkgColor: p.layer,
            noteTextColor: p.text,
            noteBorderColor: p.border,
            actorBkg: p.node,
            actorBorder: p.accent,
            actorTextColor: p.text,
            actorLineColor: p.line,
            signalColor: p.muted,
            signalTextColor: p.text,
            labelBoxBkgColor: p.node,
            labelBoxBorderColor: p.accent,
            labelTextColor: p.text,
            loopTextColor: p.text,
            activationBkgColor: p.cluster,
            activationBorderColor: p.accent,
            sequenceNumberColor: p.surface,
            errorBkgColor: p.surface,
            errorTextColor: p.error,
            // 원형 차트
            pieStrokeColor: p.surface,
            pieStrokeWidth: "2px",
            pieOuterStrokeColor: p.border,
            pieOuterStrokeWidth: "1px",
            pieOpacity: "1",
            pieTitleTextSize: "16px",
            pieTitleTextColor: p.text,
            pieSectionTextSize: "13px",
            pieSectionTextColor: p.dark ? "#f9fafb" : "#0f1115",
            pieLegendTextSize: "13px",
            pieLegendTextColor: p.text,
            // 간트 차트
            gridColor: p.border,
            sectionBkgColor: p.cluster,
            altSectionBkgColor: p.surface,
            sectionBkgColor2: p.cluster,
            taskBkgColor: p.node,
            taskBorderColor: p.accent,
            taskTextColor: p.text,
            taskTextLightColor: p.text,
            taskTextDarkColor: p.text,
            taskTextOutsideColor: p.text,
            activeTaskBkgColor: p.tint,
            activeTaskBorderColor: p.accent,
            doneTaskBkgColor: p.cluster,
            doneTaskBorderColor: p.faint,
            critBkgColor: p.dark ? "#5a2a2a" : "#fde8e8",
            critBorderColor: p.error,
            todayLineColor: p.error,
            excludeBkgColor: p.cluster,
            ...categorical(p)
          },
          flowchart: { padding: 14, nodeSpacing: 44, rankSpacing: 52, wrappingWidth: 220, subGraphTitleMargin: { top: 4, bottom: 8 } },
          sequence: {
            useMaxWidth: true,
            mirrorActors: false,
            width: 120,
            height: 44,
            actorMargin: 48,
            boxMargin: 8,
            messageFontSize: 14,
            actorFontSize: 14,
            noteFontSize: 13,
            messageMargin: 36
          },
          gantt: { useWidth: 720, barHeight: 22, barGap: 6, topPadding: 48, leftPadding: 80, fontSize: 12, sectionFontSize: 12, gridLineStartPadding: 32 },
          pie: { textPosition: 0.7 }
        };
      }
      
      // src/mermaid/palette-store.js
      function createPaletteStore(win = window) {
        const doc = win.document;
        let current = null;
        let key = "";
        const listeners = /* @__PURE__ */ new Set();
        let observer = null;
        let media = null;
        const compute = () => {
          const body = doc.body;
          if (!body) return readPalette(() => "", false, "");
          const style = win.getComputedStyle(body);
          const dark = body.hasAttribute("data-ds-dark-theme");
          return readPalette((name) => style.getPropertyValue(name), dark, style.fontFamily);
        };
        const refresh = () => {
          const next = compute();
          const nextKey = paletteKey(next);
          if (nextKey === key) return;
          current = next;
          key = nextKey;
          for (const fn of listeners) fn();
        };
        let frame = 0;
        const schedule = () => {
          if (frame) return;
          frame = win.requestAnimationFrame(() => {
            frame = 0;
            refresh();
          });
        };
        const start = () => {
          observer = new win.MutationObserver(schedule);
          const opts = { attributes: true, attributeFilter: ["data-ds-dark-theme", "style", "class", "data-ds-theme-source", "data-theme"] };
          observer.observe(doc.documentElement, opts);
          if (doc.body) observer.observe(doc.body, opts);
          if (doc.head) observer.observe(doc.head, { childList: true, subtree: true, characterData: true });
          media = win.matchMedia?.("(prefers-color-scheme: dark)");
          media?.addEventListener?.("change", schedule);
        };
        const stop = () => {
          observer?.disconnect();
          observer = null;
          media?.removeEventListener?.("change", schedule);
          media = null;
          if (frame) win.cancelAnimationFrame(frame);
          frame = 0;
        };
        return {
          getSnapshot() {
            if (!current) {
              current = compute();
              key = paletteKey(current);
            }
            return current;
          },
          subscribe(fn) {
            listeners.add(fn);
            if (listeners.size === 1) start();
            return () => {
              listeners.delete(fn);
              if (listeners.size === 0) stop();
            };
          },
          refresh
        };
      }
      
      // src/mermaid/render.js
      function svgSize(svg) {
        const open = /<svg\b[^>]*>/i.exec(svg)?.[0] ?? "";
        const vb = /viewBox\s*=\s*["']\s*([-\d.e]+)[\s,]+([-\d.e]+)[\s,]+([\d.e]+)[\s,]+([\d.e]+)\s*["']/i.exec(open);
        if (vb) return { width: +vb[3], height: +vb[4] };
        const w = /\bwidth\s*=\s*["']([\d.]+)(px)?["']/i.exec(open);
        const h = /\bheight\s*=\s*["']([\d.]+)(px)?["']/i.exec(open);
        return { width: w ? +w[1] : 0, height: h ? +h[1] : 0 };
      }
      function createRenderer(loadLibrary, { cacheSize = 60 } = {}) {
        let library = null;
        let seq = 0;
        let tail = Promise.resolve();
        let configured = "";
        const cache = /* @__PURE__ */ new Map();
        const load = () => {
          if (!library) {
            library = Promise.resolve().then(loadLibrary).then((mod) => {
              const m = mod?.default?.render ? mod.default : mod?.mermaid?.render ? mod.mermaid : mod;
              if (!m || typeof m.render !== "function") throw new Error("mermaid module has no render()");
              return m;
            });
            library.catch(() => {
              library = null;
            });
          }
          return library;
        };
        const serial = (job) => {
          const run = tail.then(job, job);
          tail = run.then(() => {
          }, () => {
          });
          return run;
        };
        function remember(key, promise) {
          cache.set(key, promise);
          promise.catch(() => {
          });
          while (cache.size > cacheSize) cache.delete(cache.keys().next().value);
          return promise;
        }
        function render(code, palette) {
          const text = String(code ?? "");
          if (text.length > MAX_TEXT) {
            const error = new Error("too big");
            error.code = "TOO_BIG";
            return Promise.reject(error);
          }
          const key = `${paletteKey(palette)}\0${text}`;
          const hit = cache.get(key);
          if (hit) {
            cache.delete(key);
            cache.set(key, hit);
            return hit;
          }
          const loaded = load().catch((error) => {
            cache.delete(key);
            const wrapped = new Error(String(error?.message ?? error));
            wrapped.code = "LOAD";
            throw wrapped;
          });
          return remember(key, loaded.then((mermaid) => serial(async () => {
            const themeKey = paletteKey(palette);
            if (configured !== themeKey) {
              mermaid.initialize(mermaidConfig(palette));
              configured = themeKey;
            }
            const id = `dsh-mermaid-${Date.now().toString(36)}-${++seq}`;
            try {
              await mermaid.parse(text);
              const result = await mermaid.render(id, text);
              const size = svgSize(result.svg);
              return { svg: result.svg, diagramType: result.diagramType ?? "", ...size };
            } finally {
              const strays = typeof document === "undefined" ? [] : document.querySelectorAll(`#d${id}, #${id}, #i${id}`);
              for (const stray of strays) {
                if (!stray.closest("[data-dsh-mermaid]")) stray.remove();
              }
            }
          })));
        }
        return { render, load, get loaded() {
          return library !== null;
        } };
      }
      
      // src/mermaid/ui.jsx
      var import_react6 = __toESM(require("react"), 1);
      var import_react_dom2 = require("react-dom");
      
      // src/mermaid/icons.jsx
      var import_react5 = __toESM(require("react"), 1);
      var PATHS = {
        copy: [["rect", { width: 14, height: 14, x: 8, y: 8, rx: 2, ry: 2 }], ["path", { d: "M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" }]],
        check: [["path", { d: "M20 6 9 17l-5-5" }]],
        expand: [["path", { d: "M15 3h6v6" }], ["path", { d: "m21 3-7 7" }], ["path", { d: "m3 21 7-7" }], ["path", { d: "M9 21H3v-6" }]],
        // 광학 보정: 아래쪽 받침 때문에 눈에 보이는 중심이 1px쯤 아래로 쏠려 전체를 1.5칸 올렸다.
        download: [["path", { d: "M12 13.5V1.5" }], ["path", { d: "M21 13.5v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" }], ["path", { d: "m7 8.5 5 5 5-5" }]],
        image: [["rect", { width: 18, height: 18, x: 3, y: 3, rx: 2, ry: 2 }], ["circle", { cx: 9, cy: 9, r: 2 }], ["path", { d: "m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" }]],
        fileImage: [["path", { d: "M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z" }], ["path", { d: "M14 2v5a1 1 0 0 0 1 1h5" }], ["circle", { cx: 10, cy: 12, r: 2 }], ["path", { d: "m20 17-1.296-1.296a2.41 2.41 0 0 0-3.408 0L9 22" }]],
        fileCode: [["path", { d: "M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z" }], ["path", { d: "M14 2v5a1 1 0 0 0 1 1h5" }], ["path", { d: "M10 12.5 8 15l2 2.5" }], ["path", { d: "m14 12.5 2 2.5-2 2.5" }]],
        fileDown: [["path", { d: "M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z" }], ["path", { d: "M14 2v5a1 1 0 0 0 1 1h5" }], ["path", { d: "M12 18v-6" }], ["path", { d: "m9 15 3 3 3-3" }]],
        x: [["path", { d: "M18 6 6 18" }], ["path", { d: "m6 6 12 12" }]],
        zoomIn: [["circle", { cx: 11, cy: 11, r: 8 }], ["line", { x1: 21, x2: 16.65, y1: 21, y2: 16.65 }], ["line", { x1: 11, x2: 11, y1: 8, y2: 14 }], ["line", { x1: 8, x2: 14, y1: 11, y2: 11 }]],
        zoomOut: [["circle", { cx: 11, cy: 11, r: 8 }], ["line", { x1: 21, x2: 16.65, y1: 21, y2: 16.65 }], ["line", { x1: 8, x2: 14, y1: 11, y2: 11 }]],
        fit: [["path", { d: "M3 7V5a2 2 0 0 1 2-2h2" }], ["path", { d: "M17 3h2a2 2 0 0 1 2 2v2" }], ["path", { d: "M21 17v2a2 2 0 0 1-2 2h-2" }], ["path", { d: "M7 21H5a2 2 0 0 1-2-2v-2" }]],
        retry: [["path", { d: "M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" }], ["path", { d: "M21 3v5h-5" }], ["path", { d: "M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" }], ["path", { d: "M8 16H3v5" }]],
        alert: [["path", { d: "m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" }], ["path", { d: "M12 9v4" }], ["path", { d: "M12 17h.01" }]],
        workflow: [["rect", { width: 8, height: 8, x: 3, y: 3, rx: 2 }], ["path", { d: "M7 11v4a2 2 0 0 0 2 2h4" }], ["rect", { width: 8, height: 8, x: 13, y: 13, rx: 2 }]]
      };
      function Icon({ name }) {
        const parts = PATHS[name] ?? [];
        return /* @__PURE__ */ import_react5.default.createElement("svg", { className: "dshm-icon", "data-icon": name, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", focusable: "false" }, /* @__PURE__ */ import_react5.default.createElement("g", null, parts.map(([tag, attrs], i) => import_react5.default.createElement(tag, { key: i, ...attrs }))));
      }
      
      // src/mermaid/labels.js
      var NS7 = "dsh-mermaid";
      var KIND_KO = {
        flowchart: "순서도",
        sequence: "시퀀스 다이어그램",
        class: "클래스 다이어그램",
        state: "상태 다이어그램",
        er: "ER 다이어그램",
        gantt: "간트 차트",
        pie: "원형 차트",
        mindmap: "마인드맵",
        timeline: "타임라인",
        journey: "사용자 여정",
        git: "Git 그래프",
        quadrant: "사분면 차트",
        xy: "XY 차트",
        sankey: "생키 다이어그램",
        requirement: "요구사항 다이어그램",
        c4: "C4 다이어그램",
        block: "블록 다이어그램",
        packet: "패킷 다이어그램",
        architecture: "아키텍처 다이어그램",
        kanban: "칸반",
        radar: "레이더 차트",
        treemap: "트리맵",
        venn: "벤 다이어그램",
        usecase: "유스케이스 다이어그램",
        zenuml: "ZenUML 시퀀스",
        diagram: "다이어그램"
      };
      var KIND_EN = {
        flowchart: "Flowchart",
        sequence: "Sequence diagram",
        class: "Class diagram",
        state: "State diagram",
        er: "ER diagram",
        gantt: "Gantt chart",
        pie: "Pie chart",
        mindmap: "Mind map",
        timeline: "Timeline",
        journey: "User journey",
        git: "Git graph",
        quadrant: "Quadrant chart",
        xy: "XY chart",
        sankey: "Sankey diagram",
        requirement: "Requirement diagram",
        c4: "C4 diagram",
        block: "Block diagram",
        packet: "Packet diagram",
        architecture: "Architecture diagram",
        kanban: "Kanban",
        radar: "Radar chart",
        treemap: "Treemap",
        venn: "Venn diagram",
        usecase: "Use case diagram",
        zenuml: "ZenUML sequence",
        diagram: "Diagram"
      };
      var prefixed = (prefix, map) => Object.fromEntries(Object.entries(map).map(([k, v]) => [`${prefix}.${k}`, v]));
      var ko8 = {
        ...prefixed("kind", KIND_KO),
        "view.group": "보기 방식",
        "view.diagram": "그림",
        "view.code": "코드",
        "action.copy": "코드 복사",
        "action.copied": "복사했어요",
        "action.copyFailed": "복사하지 못했어요",
        "action.save": "저장",
        "action.saveMenu": "저장·내보내기",
        "action.copyImage": "이미지로 복사 (PNG)",
        "action.imageCopied": "이미지를 복사했어요",
        "action.saveSvg": "SVG 파일로 저장",
        "action.savePng": "PNG 파일로 저장",
        "action.saveSource": "Mermaid 원문 저장 (.mmd)",
        "action.saved": "{name} 파일을 저장했어요",
        "action.saveFailed": "저장하지 못했어요",
        "action.expand": "전체 화면으로 보기",
        "state.loading": "다이어그램을 그리는 중…",
        "state.streaming": "답변이 끝나면 다이어그램으로 그려요",
        "state.loadFailed": "Mermaid를 불러오지 못해 코드로 보여 드려요.",
        "state.retry": "다시 시도",
        "error.title": "다이어그램을 그리지 못했어요",
        "error.hint": "문법 오류가 있는 것 같아요. 아래 원문에서 표시한 줄을 확인해 보세요.",
        "error.line": "{line}번째 줄",
        "error.tooBig": "다이어그램이 너무 커서 그리지 않았어요(글자 {max}자까지).",
        "a11y.diagram": "{kind} 다이어그램. 코드 보기에서 원문을 읽을 수 있어요.",
        "a11y.openHint": "누르면 전체 화면으로 열려요",
        "viewer.title": "{kind} 전체 화면",
        "viewer.zoomIn": "확대",
        "viewer.zoomOut": "축소",
        "viewer.fit": "화면에 맞추기",
        "viewer.actual": "실제 크기(100%)",
        "viewer.close": "닫기",
        "viewer.help": "드래그·화살표로 이동, Ctrl+휠·+/− 키로 확대·축소, 0은 화면에 맞추기, Esc는 닫기"
      };
      var en8 = {
        ...prefixed("kind", KIND_EN),
        "view.group": "View",
        "view.diagram": "Diagram",
        "view.code": "Code",
        "action.copy": "Copy code",
        "action.copied": "Copied",
        "action.copyFailed": "Could not copy",
        "action.save": "Save",
        "action.saveMenu": "Save and export",
        "action.copyImage": "Copy as image (PNG)",
        "action.imageCopied": "Image copied",
        "action.saveSvg": "Save as SVG",
        "action.savePng": "Save as PNG",
        "action.saveSource": "Save Mermaid source (.mmd)",
        "action.saved": "Saved {name}",
        "action.saveFailed": "Could not save",
        "action.expand": "Open full screen",
        "state.loading": "Drawing the diagram…",
        "state.streaming": "The diagram is drawn when the answer finishes",
        "state.loadFailed": "Could not load Mermaid, so the code is shown.",
        "state.retry": "Try again",
        "error.title": "Could not draw the diagram",
        "error.hint": "There seems to be a syntax error. Check the marked line in the source below.",
        "error.line": "line {line}",
        "error.tooBig": "The diagram is too large to draw (up to {max} characters).",
        "a11y.diagram": "{kind}. The source is available in the code view.",
        "a11y.openHint": "Opens full screen",
        "viewer.title": "{kind}, full screen",
        "viewer.zoomIn": "Zoom in",
        "viewer.zoomOut": "Zoom out",
        "viewer.fit": "Fit to screen",
        "viewer.actual": "Actual size (100%)",
        "viewer.close": "Close",
        "viewer.help": "Drag or use arrow keys to move, Ctrl+wheel or +/− to zoom, 0 to fit, Esc to close"
      };
      var KIND_ZH = {
        flowchart: "流程图",
        sequence: "时序图",
        class: "类图",
        state: "状态图",
        er: "ER 图",
        gantt: "甘特图",
        pie: "饼图",
        mindmap: "思维导图",
        timeline: "时间线",
        journey: "用户旅程图",
        git: "Git 分支图",
        quadrant: "象限图",
        xy: "XY 图表",
        sankey: "桑基图",
        requirement: "需求图",
        c4: "C4 图",
        block: "框图",
        packet: "数据包图",
        architecture: "架构图",
        kanban: "看板",
        radar: "雷达图",
        treemap: "树状图",
        venn: "韦恩图",
        usecase: "用例图",
        zenuml: "ZenUML 时序图",
        diagram: "图表"
      };
      var KIND_JA = {
        flowchart: "フローチャート",
        sequence: "シーケンス図",
        class: "クラス図",
        state: "状態遷移図",
        er: "ER 図",
        gantt: "ガントチャート",
        pie: "円グラフ",
        mindmap: "マインドマップ",
        timeline: "タイムライン",
        journey: "ユーザージャーニー",
        git: "Git グラフ",
        quadrant: "四象限チャート",
        xy: "XY チャート",
        sankey: "サンキーダイアグラム",
        requirement: "要件図",
        c4: "C4 図",
        block: "ブロック図",
        packet: "パケット図",
        architecture: "アーキテクチャ図",
        kanban: "カンバン",
        radar: "レーダーチャート",
        treemap: "ツリーマップ",
        venn: "ベン図",
        usecase: "ユースケース図",
        zenuml: "ZenUML シーケンス",
        diagram: "図"
      };
      var KIND_ES = {
        flowchart: "Diagrama de flujo",
        sequence: "Diagrama de secuencia",
        class: "Diagrama de clases",
        state: "Diagrama de estado",
        er: "Diagrama ER",
        gantt: "Diagrama de Gantt",
        pie: "Gráfico circular",
        mindmap: "Mapa mental",
        timeline: "Línea de tiempo",
        journey: "Recorrido de usuario",
        git: "Gráfico Git",
        quadrant: "Gráfico de cuadrantes",
        xy: "Gráfico XY",
        sankey: "Diagrama de Sankey",
        requirement: "Diagrama de requisitos",
        c4: "Diagrama C4",
        block: "Diagrama de bloques",
        packet: "Diagrama de paquetes",
        architecture: "Diagrama de arquitectura",
        kanban: "Kanban",
        radar: "Gráfico radial",
        treemap: "Mapa de árbol",
        venn: "Diagrama de Venn",
        usecase: "Diagrama de casos de uso",
        zenuml: "Secuencia ZenUML",
        diagram: "Diagrama"
      };
      var KIND_FR = {
        flowchart: "Organigramme",
        sequence: "Diagramme de séquence",
        class: "Diagramme de classes",
        state: "Diagramme d’état",
        er: "Diagramme ER",
        gantt: "Diagramme de Gantt",
        pie: "Graphique circulaire",
        mindmap: "Carte mentale",
        timeline: "Chronologie",
        journey: "Parcours utilisateur",
        git: "Graphe Git",
        quadrant: "Graphique quadrant",
        xy: "Graphique XY",
        sankey: "Diagramme de Sankey",
        requirement: "Diagramme d’exigences",
        c4: "Diagramme C4",
        block: "Diagramme en blocs",
        packet: "Diagramme de paquets",
        architecture: "Diagramme d’architecture",
        kanban: "Kanban",
        radar: "Graphique radar",
        treemap: "Treemap",
        venn: "Diagramme de Venn",
        usecase: "Diagramme de cas d’utilisation",
        zenuml: "Séquence ZenUML",
        diagram: "Diagramme"
      };
      var KIND_DE = {
        flowchart: "Flussdiagramm",
        sequence: "Sequenzdiagramm",
        class: "Klassendiagramm",
        state: "Zustandsdiagramm",
        er: "ER-Diagramm",
        gantt: "Gantt-Diagramm",
        pie: "Kreisdiagramm",
        mindmap: "Mindmap",
        timeline: "Zeitleiste",
        journey: "User Journey",
        git: "Git-Graph",
        quadrant: "Quadrantendiagramm",
        xy: "XY-Diagramm",
        sankey: "Sankey-Diagramm",
        requirement: "Anforderungsdiagramm",
        c4: "C4-Diagramm",
        block: "Blockdiagramm",
        packet: "Paketdiagramm",
        architecture: "Architekturdiagramm",
        kanban: "Kanban",
        radar: "Netzdiagramm",
        treemap: "Treemap",
        venn: "Venn-Diagramm",
        usecase: "Anwendungsfalldiagramm",
        zenuml: "ZenUML-Sequenz",
        diagram: "Diagramm"
      };
      var KIND_RU = {
        flowchart: "Блок-схема",
        sequence: "Диаграмма последовательности",
        class: "Диаграмма классов",
        state: "Диаграмма состояний",
        er: "ER-диаграмма",
        gantt: "Диаграмма Ганта",
        pie: "Круговая диаграмма",
        mindmap: "Интеллект-карта",
        timeline: "Временная шкала",
        journey: "Путь пользователя",
        git: "Граф Git",
        quadrant: "Квадрантная диаграмма",
        xy: "XY-диаграмма",
        sankey: "Диаграмма Сэнки",
        requirement: "Диаграмма требований",
        c4: "Диаграмма C4",
        block: "Блочная диаграмма",
        packet: "Диаграмма пакетов",
        architecture: "Диаграмма архитектуры",
        kanban: "Канбан",
        radar: "Лепестковая диаграмма",
        treemap: "Древовидная карта",
        venn: "Диаграмма Венна",
        usecase: "Диаграмма вариантов использования",
        zenuml: "Последовательность ZenUML",
        diagram: "Диаграмма"
      };
      var KIND_PT = {
        flowchart: "Fluxograma",
        sequence: "Diagrama de sequência",
        class: "Diagrama de classes",
        state: "Diagrama de estado",
        er: "Diagrama ER",
        gantt: "Gráfico de Gantt",
        pie: "Gráfico de pizza",
        mindmap: "Mapa mental",
        timeline: "Linha do tempo",
        journey: "Jornada do usuário",
        git: "Grafo Git",
        quadrant: "Gráfico de quadrantes",
        xy: "Gráfico XY",
        sankey: "Diagrama de Sankey",
        requirement: "Diagrama de requisitos",
        c4: "Diagrama C4",
        block: "Diagrama de blocos",
        packet: "Diagrama de pacotes",
        architecture: "Diagrama de arquitetura",
        kanban: "Kanban",
        radar: "Gráfico de radar",
        treemap: "Treemap",
        venn: "Diagrama de Venn",
        usecase: "Diagrama de casos de uso",
        zenuml: "Sequência ZenUML",
        diagram: "Diagrama"
      };
      var zh8 = {
        ...prefixed("kind", KIND_ZH),
        "view.group": "视图模式",
        "view.diagram": "图表",
        "view.code": "代码",
        "action.copy": "复制代码",
        "action.copied": "已复制",
        "action.copyFailed": "未能复制",
        "action.save": "保存",
        "action.saveMenu": "保存与导出",
        "action.copyImage": "复制为图片 (PNG)",
        "action.imageCopied": "已复制图片",
        "action.saveSvg": "保存为 SVG",
        "action.savePng": "保存为 PNG",
        "action.saveSource": "保存 Mermaid 源码 (.mmd)",
        "action.saved": "已保存 {name}",
        "action.saveFailed": "未能保存",
        "action.expand": "全屏查看",
        "state.loading": "正在绘制图表…",
        "state.streaming": "回答完成后将绘制图表",
        "state.loadFailed": "未能加载 Mermaid，改为显示代码。",
        "state.retry": "重试",
        "error.title": "无法绘制图表",
        "error.hint": "可能存在语法错误。请查看下方源码中标记的行。",
        "error.line": "第 {line} 行",
        "error.tooBig": "图表过大，未进行绘制（上限 {max} 个字符）。",
        "a11y.diagram": "{kind}。可在代码视图中查看源码。",
        "a11y.openHint": "点击后全屏打开",
        "viewer.title": "{kind}（全屏）",
        "viewer.zoomIn": "放大",
        "viewer.zoomOut": "缩小",
        "viewer.fit": "适应屏幕",
        "viewer.actual": "实际大小 (100%)",
        "viewer.close": "关闭",
        "viewer.help": "拖动或方向键移动，Ctrl+滚轮或 +/− 缩放，0 适应屏幕，Esc 关闭"
      };
      var ja8 = {
        ...prefixed("kind", KIND_JA),
        "view.group": "表示形式",
        "view.diagram": "図",
        "view.code": "コード",
        "action.copy": "コードをコピー",
        "action.copied": "コピーしました",
        "action.copyFailed": "コピーできませんでした",
        "action.save": "保存",
        "action.saveMenu": "保存・エクスポート",
        "action.copyImage": "画像としてコピー (PNG)",
        "action.imageCopied": "画像をコピーしました",
        "action.saveSvg": "SVG として保存",
        "action.savePng": "PNG として保存",
        "action.saveSource": "Mermaid ソースを保存 (.mmd)",
        "action.saved": "{name} を保存しました",
        "action.saveFailed": "保存できませんでした",
        "action.expand": "全画面で表示",
        "state.loading": "図を描画しています…",
        "state.streaming": "回答が完了すると図を描画します",
        "state.loadFailed": "Mermaid を読み込めないためコードを表示します。",
        "state.retry": "再試行",
        "error.title": "図を描画できませんでした",
        "error.hint": "構文エラーがあるようです。下のソースで印の付いた行を確認してください。",
        "error.line": "{line} 行目",
        "error.tooBig": "図が大きすぎるため描画しませんでした（上限 {max} 文字）。",
        "a11y.diagram": "{kind}。コード表示でソースを確認できます。",
        "a11y.openHint": "クリックで全画面表示",
        "viewer.title": "{kind}（全画面）",
        "viewer.zoomIn": "拡大",
        "viewer.zoomOut": "縮小",
        "viewer.fit": "画面に合わせる",
        "viewer.actual": "実際のサイズ (100%)",
        "viewer.close": "閉じる",
        "viewer.help": "ドラッグ・矢印キーで移動、Ctrl+ホイール・+/− で拡大縮小、0 で画面に合わせる、Esc で閉じる"
      };
      var es8 = {
        ...prefixed("kind", KIND_ES),
        "view.group": "Vista",
        "view.diagram": "Diagrama",
        "view.code": "Código",
        "action.copy": "Copiar código",
        "action.copied": "Copiado",
        "action.copyFailed": "No se pudo copiar",
        "action.save": "Guardar",
        "action.saveMenu": "Guardar y exportar",
        "action.copyImage": "Copiar como imagen (PNG)",
        "action.imageCopied": "Imagen copiada",
        "action.saveSvg": "Guardar como SVG",
        "action.savePng": "Guardar como PNG",
        "action.saveSource": "Guardar fuente Mermaid (.mmd)",
        "action.saved": "Se guardó {name}",
        "action.saveFailed": "No se pudo guardar",
        "action.expand": "Abrir a pantalla completa",
        "state.loading": "Dibujando el diagrama…",
        "state.streaming": "El diagrama se dibujará al terminar la respuesta",
        "state.loadFailed": "No se pudo cargar Mermaid, así que se muestra el código.",
        "state.retry": "Reintentar",
        "error.title": "No se pudo dibujar el diagrama",
        "error.hint": "Parece haber un error de sintaxis. Revisa la línea marcada en el código de abajo.",
        "error.line": "línea {line}",
        "error.tooBig": "El diagrama es demasiado grande para dibujarlo (hasta {max} caracteres).",
        "a11y.diagram": "{kind}. El código fuente está en la vista de código.",
        "a11y.openHint": "Abre en pantalla completa",
        "viewer.title": "{kind}, pantalla completa",
        "viewer.zoomIn": "Acercar",
        "viewer.zoomOut": "Alejar",
        "viewer.fit": "Ajustar a pantalla",
        "viewer.actual": "Tamaño real (100 %)",
        "viewer.close": "Cerrar",
        "viewer.help": "Arrastra o usa flechas para moverte, Ctrl+rueda o +/− para zoom, 0 para ajustar, Esc para cerrar"
      };
      var fr8 = {
        ...prefixed("kind", KIND_FR),
        "view.group": "Affichage",
        "view.diagram": "Diagramme",
        "view.code": "Code",
        "action.copy": "Copier le code",
        "action.copied": "Copié",
        "action.copyFailed": "Impossible de copier",
        "action.save": "Enregistrer",
        "action.saveMenu": "Enregistrer et exporter",
        "action.copyImage": "Copier en image (PNG)",
        "action.imageCopied": "Image copiée",
        "action.saveSvg": "Enregistrer en SVG",
        "action.savePng": "Enregistrer en PNG",
        "action.saveSource": "Enregistrer la source Mermaid (.mmd)",
        "action.saved": "{name} enregistré",
        "action.saveFailed": "Impossible d’enregistrer",
        "action.expand": "Ouvrir en plein écran",
        "state.loading": "Dessin du diagramme…",
        "state.streaming": "Le diagramme sera dessiné à la fin de la réponse",
        "state.loadFailed": "Impossible de charger Mermaid, affichage du code.",
        "state.retry": "Réessayer",
        "error.title": "Impossible de dessiner le diagramme",
        "error.hint": "Il semble y avoir une erreur de syntaxe. Vérifiez la ligne marquée ci-dessous.",
        "error.line": "ligne {line}",
        "error.tooBig": "Le diagramme est trop volumineux (max. {max} caractères).",
        "a11y.diagram": "{kind}. La source est disponible dans la vue code.",
        "a11y.openHint": "Ouvre en plein écran",
        "viewer.title": "{kind}, plein écran",
        "viewer.zoomIn": "Zoomer",
        "viewer.zoomOut": "Dézoomer",
        "viewer.fit": "Adapter à l’écran",
        "viewer.actual": "Taille réelle (100 %)",
        "viewer.close": "Fermer",
        "viewer.help": "Glissez ou utilisez les flèches pour déplacer, Ctrl+molette ou +/− pour zoomer, 0 pour adapter, Esc pour fermer"
      };
      var de8 = {
        ...prefixed("kind", KIND_DE),
        "view.group": "Ansicht",
        "view.diagram": "Diagramm",
        "view.code": "Code",
        "action.copy": "Code kopieren",
        "action.copied": "Kopiert",
        "action.copyFailed": "Konnte nicht kopiert werden",
        "action.save": "Speichern",
        "action.saveMenu": "Speichern und exportieren",
        "action.copyImage": "Als Bild kopieren (PNG)",
        "action.imageCopied": "Bild kopiert",
        "action.saveSvg": "Als SVG speichern",
        "action.savePng": "Als PNG speichern",
        "action.saveSource": "Mermaid-Quelltext speichern (.mmd)",
        "action.saved": "{name} gespeichert",
        "action.saveFailed": "Konnte nicht gespeichert werden",
        "action.expand": "Vollbild öffnen",
        "state.loading": "Diagramm wird gezeichnet…",
        "state.streaming": "Das Diagramm wird nach Abschluss der Antwort gezeichnet",
        "state.loadFailed": "Mermaid konnte nicht geladen werden, Code wird angezeigt.",
        "state.retry": "Erneut versuchen",
        "error.title": "Diagramm konnte nicht gezeichnet werden",
        "error.hint": "Vermutlich ein Syntaxfehler. Prüfen Sie die markierte Zeile im Quelltext.",
        "error.line": "Zeile {line}",
        "error.tooBig": "Diagramm ist zu groß zum Zeichnen (bis zu {max} Zeichen).",
        "a11y.diagram": "{kind}. Der Quelltext ist in der Code-Ansicht verfügbar.",
        "a11y.openHint": "Öffnet Vollbild",
        "viewer.title": "{kind}, Vollbild",
        "viewer.zoomIn": "Vergrößern",
        "viewer.zoomOut": "Verkleinern",
        "viewer.fit": "An Bildschirm anpassen",
        "viewer.actual": "Originalgröße (100 %)",
        "viewer.close": "Schließen",
        "viewer.help": "Ziehen oder Pfeiltasten zum Bewegen, Ctrl+Mausrad oder +/− zum Zoomen, 0 zum Anpassen, Esc zum Schließen"
      };
      var ru8 = {
        ...prefixed("kind", KIND_RU),
        "view.group": "Вид",
        "view.diagram": "Диаграмма",
        "view.code": "Код",
        "action.copy": "Копировать код",
        "action.copied": "Скопировано",
        "action.copyFailed": "Не удалось скопировать",
        "action.save": "Сохранить",
        "action.saveMenu": "Сохранить и экспортировать",
        "action.copyImage": "Копировать как изображение (PNG)",
        "action.imageCopied": "Изображение скопировано",
        "action.saveSvg": "Сохранить как SVG",
        "action.savePng": "Сохранить как PNG",
        "action.saveSource": "Сохранить исходник Mermaid (.mmd)",
        "action.saved": "Сохранено: {name}",
        "action.saveFailed": "Не удалось сохранить",
        "action.expand": "Открыть на весь экран",
        "state.loading": "Отрисовка диаграммы…",
        "state.streaming": "Диаграмма появится после завершения ответа",
        "state.loadFailed": "Не удалось загрузить Mermaid, показан код.",
        "state.retry": "Повторить",
        "error.title": "Не удалось построить диаграмму",
        "error.hint": "Похоже на синтаксическую ошибку. Проверьте отмеченную строку ниже.",
        "error.line": "строка {line}",
        "error.tooBig": "Диаграмма слишком велика для отрисовки (до {max} символов).",
        "a11y.diagram": "{kind}. Исходник доступен в режиме кода.",
        "a11y.openHint": "Открыть на весь экран",
        "viewer.title": "{kind}, полный экран",
        "viewer.zoomIn": "Увеличить",
        "viewer.zoomOut": "Уменьшить",
        "viewer.fit": "По размеру экрана",
        "viewer.actual": "Исходный размер (100 %)",
        "viewer.close": "Закрыть",
        "viewer.help": "Перетаскивание или стрелки для перемещения, Ctrl+колёсико или +/− для масштаба, 0 — по экрану, Esc — закрыть"
      };
      var pt8 = {
        ...prefixed("kind", KIND_PT),
        "view.group": "Visualização",
        "view.diagram": "Diagrama",
        "view.code": "Código",
        "action.copy": "Copiar código",
        "action.copied": "Copiado",
        "action.copyFailed": "Não foi possível copiar",
        "action.save": "Salvar",
        "action.saveMenu": "Salvar e exportar",
        "action.copyImage": "Copiar como imagem (PNG)",
        "action.imageCopied": "Imagem copiada",
        "action.saveSvg": "Salvar como SVG",
        "action.savePng": "Salvar como PNG",
        "action.saveSource": "Salvar código Mermaid (.mmd)",
        "action.saved": "{name} salvo",
        "action.saveFailed": "Não foi possível salvar",
        "action.expand": "Abrir em tela cheia",
        "state.loading": "Desenhando diagrama…",
        "state.streaming": "O diagrama será desenhado quando a resposta terminar",
        "state.loadFailed": "Não foi possível carregar o Mermaid; exibindo código.",
        "state.retry": "Tentar novamente",
        "error.title": "Não foi possível desenhar o diagrama",
        "error.hint": "Parece haver um erro de sintaxe. Verifique a linha marcada no código abaixo.",
        "error.line": "linha {line}",
        "error.tooBig": "O diagrama é grande demais para desenhar (até {max} caracteres).",
        "a11y.diagram": "{kind}. O código-fonte está na visualização de código.",
        "a11y.openHint": "Abre em tela cheia",
        "viewer.title": "{kind}, tela cheia",
        "viewer.zoomIn": "Ampliar",
        "viewer.zoomOut": "Reduzir",
        "viewer.fit": "Ajustar à tela",
        "viewer.actual": "Tamanho real (100%)",
        "viewer.close": "Fechar",
        "viewer.help": "Arraste ou use setas para mover, Ctrl+roda ou +/− para zoom, 0 para ajustar, Esc para fechar"
      };
      var dictionaries8 = { ko: ko8, en: en8, zh: zh8, ja: ja8, es: es8, fr: fr8, de: de8, ru: ru8, pt: pt8 };
      var fill6 = (template, params) => String(template).replace(/\{(\w+)\}/g, (m, k) => params && k in params ? String(params[k]) : m);
      function translator(t, fallback) {
        const lang = typeof document !== "undefined" ? String(document.documentElement?.lang || "ko").trim().toLowerCase().split(/[-_]/)[0] : "ko";
        const dict = fallback ?? dictionaries8[lang] ?? en8;
        return (key, params) => {
          let value;
          try {
            value = typeof t === "function" ? t(key, params) : void 0;
          } catch {
            value = void 0;
          }
          if (typeof value !== "string" || value === "" || value === key || value.endsWith(`.${key}`)) value = fill6(dict[key] ?? key, params);
          return value;
        };
      }
      
      // src/mermaid/source.js
      var KINDS = [
        [/^(flowchart|graph)\b/i, "flowchart"],
        [/^sequenceDiagram\b/, "sequence"],
        [/^classDiagram(-v2)?\b/, "class"],
        [/^stateDiagram(-v2)?\b/, "state"],
        [/^erDiagram\b/, "er"],
        [/^gantt\b/, "gantt"],
        [/^pie\b/, "pie"],
        [/^mindmap\b/, "mindmap"],
        [/^timeline\b/, "timeline"],
        [/^journey\b/, "journey"],
        [/^gitGraph\b/, "git"],
        [/^quadrantChart\b/, "quadrant"],
        [/^xychart(-beta)?\b/, "xy"],
        [/^sankey(-beta)?\b/, "sankey"],
        [/^requirementDiagram\b/, "requirement"],
        [/^C4(Context|Container|Component|Dynamic|Deployment)\b/, "c4"],
        [/^block(-beta)?\b/, "block"],
        [/^packet(-beta)?\b/, "packet"],
        [/^architecture(-beta)?\b/, "architecture"],
        [/^kanban\b/, "kanban"],
        [/^radar(-beta)?\b/, "radar"],
        [/^treemap(-beta)?\b/, "treemap"],
        [/^venn(-beta)?\b/, "venn"],
        [/^usecase\b/i, "usecase"],
        [/^zenuml\b/, "zenuml"]
      ];
      function headerLine(code) {
        const lines = String(code ?? "").replace(/\r\n?/g, "\n").split("\n");
        let i = 0;
        while (i < lines.length && lines[i].trim() === "") i++;
        if (lines[i]?.trim() === "---") {
          i++;
          while (i < lines.length && lines[i].trim() !== "---") i++;
          i++;
        }
        for (; i < lines.length; i++) {
          const line = lines[i].trim();
          if (line === "" || line.startsWith("%%")) continue;
          return line;
        }
        return "";
      }
      function detectKind(code) {
        const head = headerLine(code);
        for (const [pattern, kind] of KINDS) if (pattern.test(head)) return kind;
        return "diagram";
      }
      function describeError(error) {
        const message = String(error?.message ?? error ?? "").trim();
        let line = null;
        const m = /on line (\d+)/i.exec(message) ?? /\bline:?\s*(\d+)/i.exec(message);
        if (m) line = Number(m[1]);
        const lines = message.split("\n").map((s) => s.trim()).filter(Boolean);
        let expecting = lines.find((s) => /^Expecting\b/.test(s));
        if (expecting) {
          const m2 = /^Expecting (.*?)(,? got .*)?$/.exec(expecting);
          const tokens = m2 ? m2[1].split(/,\s*/) : [];
          if (tokens.length > 3) expecting = `Expecting ${tokens.slice(0, 3).join(", ")}, …${m2[2] ? m2[2].replace(/^,/, "") : ""}`;
        }
        let summary = lines[0] ?? "";
        if (expecting && expecting !== summary) summary = `${summary} ${expecting}`;
        if (summary.length > 240) summary = `${summary.slice(0, 239)}…`;
        return { summary, line: Number.isInteger(line) && line > 0 ? line : null };
      }
      function fileStem2(code, kind) {
        const title = /^\s*(?:pie\s+)?title\s*:?\s*(.+)$/m.exec(String(code ?? ""))?.[1];
        const base = (title || `mermaid-${kind}`).replace(/["'`]/g, "").trim();
        const safe = base.replace(/[\\/:*?<>|\u0000-\u001f]+/g, " ").replace(/\s+/g, "-").slice(0, 60).replace(/^-+|-+$/g, "");
        return safe || "mermaid";
      }
      
      // src/mermaid/export.js
      function standaloneSvg(svg, { width, height, background }) {
        const doc = new DOMParser().parseFromString(svg, "image/svg+xml");
        const root = doc.documentElement;
        if (!root || root.nodeName.toLowerCase() !== "svg" || doc.querySelector("parsererror")) return svg;
        root.setAttribute("xmlns", "http://www.w3.org/2000/svg");
        root.setAttribute("xmlns:xlink", "http://www.w3.org/1999/xlink");
        if (width > 0 && height > 0) {
          root.setAttribute("width", String(Math.ceil(width)));
          root.setAttribute("height", String(Math.ceil(height)));
        }
        root.removeAttribute("style");
        if (background) root.setAttribute("style", `background-color: ${background}`);
        return new XMLSerializer().serializeToString(root);
      }
      async function pngBlob(svgText, { width, height, background, scale = 2 }) {
        const w = Math.max(1, Math.ceil(width));
        const h = Math.max(1, Math.ceil(height));
        const factor = Math.min(scale, 16e3 / w, 16e3 / h, Math.sqrt(24e6 / (w * h)));
        const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgText)}`;
        const image = new Image();
        image.decoding = "async";
        await new Promise((resolve, reject) => {
          image.onload = resolve;
          image.onerror = () => reject(new Error("image load failed"));
          image.src = url;
        });
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(w * factor));
        canvas.height = Math.max(1, Math.round(h * factor));
        const g = canvas.getContext("2d");
        if (!g) throw new Error("canvas 2d unavailable");
        if (background) {
          g.fillStyle = background;
          g.fillRect(0, 0, canvas.width, canvas.height);
        }
        g.drawImage(image, 0, 0, canvas.width, canvas.height);
        return await new Promise((resolve, reject) => canvas.toBlob((b) => b ? resolve(b) : reject(new Error("toBlob failed")), "image/png"));
      }
      function saveBlob(blob, name) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = name;
        a.rel = "noopener";
        a.style.display = "none";
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 3e4);
      }
      async function copyText2(text) {
        if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(text);
        const area = document.createElement("textarea");
        area.value = text;
        area.setAttribute("readonly", "");
        area.style.cssText = "position:fixed;left:-9999px;top:0";
        document.body.appendChild(area);
        area.select();
        const ok = document.execCommand("copy");
        area.remove();
        if (!ok) throw new Error("copy failed");
      }
      async function copyPng(blobPromise) {
        if (!navigator.clipboard?.write || typeof ClipboardItem === "undefined") throw new Error("image clipboard unavailable");
        await navigator.clipboard.write([new ClipboardItem({ "image/png": blobPromise })]);
      }
      
      // src/mermaid/viewport.js
      var MIN_SCALE = 0.1;
      var MAX_SCALE = 8;
      var STEP = 1.25;
      var clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
      function fitView(content, frame, padding = 32) {
        const w = Math.max(1, content.width);
        const h = Math.max(1, content.height);
        const fw = Math.max(1, frame.width - padding * 2);
        const fh = Math.max(1, frame.height - padding * 2);
        const scale = clamp(Math.min(fw / w, fh / h, 2), MIN_SCALE, MAX_SCALE);
        return { scale, x: (frame.width - w * scale) / 2, y: (frame.height - h * scale) / 2 };
      }
      function zoomAt(view, nextScale, px, py) {
        const scale = clamp(nextScale, MIN_SCALE, MAX_SCALE);
        const k = scale / view.scale;
        return { scale, x: px - (px - view.x) * k, y: py - (py - view.y) * k };
      }
      function wheelFactor(deltaY, deltaMode = 0) {
        const pixels = deltaMode === 1 ? deltaY * 16 : deltaMode === 2 ? deltaY * 400 : deltaY;
        return Math.exp(-clamp(pixels, -120, 120) * 35e-4);
      }
      function keepVisible(view, content, frame, margin = 48) {
        const w = content.width * view.scale;
        const h = content.height * view.scale;
        return {
          scale: view.scale,
          x: clamp(view.x, margin - w, frame.width - margin),
          y: clamp(view.y, margin - h, frame.height - margin)
        };
      }
      function inlineWidth(natural, available, minRatio = 0.8) {
        if (!(natural > 0)) return available;
        if (natural <= available) return natural;
        return Math.max(available, natural * minRatio);
      }
      
      // src/mermaid/ui.jsx
      var SHADOW_CSS = ":host{display:block}svg{display:block;width:100%!important;height:auto!important;max-width:none!important}";
      function ShadowSvg({ svg, className, style }) {
        const host = (0, import_react6.useRef)(null);
        (0, import_react6.useLayoutEffect)(() => {
          const el = host.current;
          if (!el) return;
          const root = el.shadowRoot ?? el.attachShadow({ mode: "open" });
          root.innerHTML = `<style>${SHADOW_CSS}</style>${svg}`;
        }, [svg]);
        return /* @__PURE__ */ import_react6.default.createElement("div", { ref: host, className, style, "data-dsh-mermaid": "" });
      }
      function useSeen(ref) {
        const [seen, setSeen] = (0, import_react6.useState)(false);
        (0, import_react6.useEffect)(() => {
          if (seen) return void 0;
          const el = ref.current;
          if (!el || typeof IntersectionObserver === "undefined") {
            setSeen(true);
            return void 0;
          }
          const io = new IntersectionObserver((entries) => {
            if (entries.some((e) => e.isIntersecting)) {
              setSeen(true);
              io.disconnect();
            }
          }, { rootMargin: "600px 0px" });
          io.observe(el);
          return () => io.disconnect();
        }, [seen, ref]);
        return seen;
      }
      function useWidth(ref, key) {
        const [width, setWidth] = (0, import_react6.useState)(0);
        (0, import_react6.useLayoutEffect)(() => {
          const el = ref.current;
          if (!el) return void 0;
          setWidth(el.clientWidth);
          if (typeof ResizeObserver === "undefined") return void 0;
          const ro = new ResizeObserver(() => setWidth(el.clientWidth));
          ro.observe(el);
          return () => ro.disconnect();
        }, [key]);
        return width;
      }
      function useFlash() {
        const [flash, setFlash] = (0, import_react6.useState)(null);
        const timer = (0, import_react6.useRef)(0);
        (0, import_react6.useEffect)(() => () => clearTimeout(timer.current), []);
        const show = (0, import_react6.useCallback)((text, tone = "ok") => {
          clearTimeout(timer.current);
          setFlash({ text, tone, at: Date.now() });
          timer.current = setTimeout(() => setFlash(null), 1800);
        }, []);
        return [flash, show];
      }
      function CodeView({ code, errorLine, t }) {
        const lines = (0, import_react6.useMemo)(() => String(code).replace(/\r\n?/g, "\n").split("\n"), [code]);
        const width = String(lines.length).length;
        return /* @__PURE__ */ import_react6.default.createElement("pre", { className: "dshm-code", style: { "--dshm-gutter": `${width}ch` }, tabIndex: 0 }, /* @__PURE__ */ import_react6.default.createElement("code", null, lines.map((line, i) => {
          const bad = errorLine === i + 1;
          return /* @__PURE__ */ import_react6.default.createElement("span", { key: i, className: "dshm-line", "data-bad": bad ? "" : void 0 }, /* @__PURE__ */ import_react6.default.createElement("span", { className: "dshm-ln", "aria-hidden": "true" }, i + 1), /* @__PURE__ */ import_react6.default.createElement("span", { className: "dshm-lc" }, line === "" ? "​" : line), bad ? /* @__PURE__ */ import_react6.default.createElement("span", { className: "dshm-sr" }, ` (${t("error.line", { line: i + 1 })})`) : null, "\n");
        })));
      }
      function SaveMenu({ anchor, items, onClose, label }) {
        const menu = (0, import_react6.useRef)(null);
        const [pos, setPos] = (0, import_react6.useState)(null);
        (0, import_react6.useLayoutEffect)(() => {
          const place = () => {
            const a = anchor.current?.getBoundingClientRect();
            const m = menu.current;
            if (!a || !m) return;
            const EDGE3 = 8;
            const mw = m.offsetWidth;
            const mh = m.offsetHeight;
            let left = Math.min(a.right - mw, window.innerWidth - EDGE3 - mw);
            left = Math.max(EDGE3, left);
            let top = a.bottom + 6;
            if (top + mh > window.innerHeight - EDGE3) top = Math.max(EDGE3, a.top - 6 - mh);
            setPos({ left, top });
          };
          place();
          window.addEventListener("resize", place);
          window.addEventListener("scroll", place, true);
          return () => {
            window.removeEventListener("resize", place);
            window.removeEventListener("scroll", place, true);
          };
        }, [anchor]);
        const focused = (0, import_react6.useRef)(false);
        (0, import_react6.useEffect)(() => {
          if (!pos || focused.current) return;
          focused.current = true;
          menu.current?.querySelector("[role=menuitem]")?.focus();
        }, [pos]);
        (0, import_react6.useEffect)(() => {
          const onDown = (e) => {
            if (menu.current?.contains(e.target) || anchor.current?.contains(e.target)) return;
            onClose(false);
          };
          document.addEventListener("pointerdown", onDown, true);
          return () => document.removeEventListener("pointerdown", onDown, true);
        }, [anchor, onClose]);
        const onKeyDown = (e) => {
          const all = [...menu.current.querySelectorAll("[role=menuitem]")];
          const i = all.indexOf(document.activeElement);
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            const next = e.key === "ArrowDown" ? (i + 1) % all.length : (i - 1 + all.length) % all.length;
            all[next]?.focus();
          } else if (e.key === "Home" || e.key === "End") {
            e.preventDefault();
            all[e.key === "Home" ? 0 : all.length - 1]?.focus();
          } else if (e.key === "Escape") {
            e.preventDefault();
            e.stopPropagation();
            onClose(true);
          } else if (e.key === "Tab") {
            onClose(false);
          }
        };
        return (0, import_react_dom2.createPortal)(
          /* @__PURE__ */ import_react6.default.createElement(
            "div",
            {
              ref: menu,
              className: "dshm-menu",
              role: "menu",
              "aria-label": label,
              onKeyDown,
              style: pos ? { left: pos.left, top: pos.top } : { visibility: "hidden", left: 0, top: 0 }
            },
            items.map((item) => /* @__PURE__ */ import_react6.default.createElement(
              "button",
              {
                key: item.id,
                type: "button",
                role: "menuitem",
                className: "dshm-menuitem",
                tabIndex: -1,
                onClick: () => {
                  onClose(true);
                  item.run();
                }
              },
              /* @__PURE__ */ import_react6.default.createElement(Icon, { name: item.icon }),
              /* @__PURE__ */ import_react6.default.createElement("span", null, item.label)
            ))
          ),
          document.body
        );
      }
      function IconButton({ icon, label, onClick, pressed, expanded, buttonRef, tone, haspopup }) {
        return /* @__PURE__ */ import_react6.default.createElement(
          "button",
          {
            ref: buttonRef,
            type: "button",
            className: "dshm-btn",
            "data-action": icon,
            "data-tone": tone,
            "aria-label": label,
            title: label,
            "aria-pressed": pressed,
            "aria-expanded": expanded,
            "aria-haspopup": haspopup,
            onClick
          },
          /* @__PURE__ */ import_react6.default.createElement(Icon, { name: icon })
        );
      }
      function Viewer({ result, title, heading, t, onClose, saveItems, background }) {
        const stage = (0, import_react6.useRef)(null);
        const dialog = (0, import_react6.useRef)(null);
        const [frame, setFrame] = (0, import_react6.useState)({ width: 0, height: 0 });
        const [view, setView] = (0, import_react6.useState)(null);
        const pointers = (0, import_react6.useRef)(/* @__PURE__ */ new Map());
        const gesture = (0, import_react6.useRef)(null);
        const content = (0, import_react6.useMemo)(() => ({ width: result.width || 400, height: result.height || 300 }), [result]);
        const helpId = (0, import_react6.useId)();
        (0, import_react6.useLayoutEffect)(() => {
          const el = stage.current;
          const measure = () => setFrame({ width: el.clientWidth, height: el.clientHeight });
          measure();
          const ro = new ResizeObserver(measure);
          ro.observe(el);
          return () => ro.disconnect();
        }, []);
        const touched = (0, import_react6.useRef)(false);
        (0, import_react6.useEffect)(() => {
          if (!frame.width) return;
          setView((v) => !v || !touched.current ? fitView(content, frame) : keepVisible(v, content, frame));
        }, [frame, content]);
        (0, import_react6.useEffect)(() => {
          const opener = document.activeElement;
          const blocked = [];
          for (const el of document.body.children) {
            if (el === dialog.current || el.inert || /^(SCRIPT|STYLE|LINK|TEMPLATE)$/.test(el.tagName)) continue;
            el.inert = true;
            blocked.push(el);
          }
          stage.current?.focus({ preventScroll: true });
          const prevOverflow = document.documentElement.style.overflow;
          document.documentElement.style.overflow = "hidden";
          return () => {
            for (const el of blocked) el.inert = false;
            document.documentElement.style.overflow = prevOverflow;
            if (opener && opener.isConnected) opener.focus?.({ preventScroll: true });
          };
        }, []);
        const apply = (0, import_react6.useCallback)((fn) => {
          touched.current = true;
          setView((v) => v ? keepVisible(fn(v), content, frame) : v);
        }, [content, frame]);
        const zoomBy = (0, import_react6.useCallback)((factor, px = frame.width / 2, py = frame.height / 2) => apply((v) => zoomAt(v, v.scale * factor, px, py)), [apply, frame]);
        const fit = (0, import_react6.useCallback)(() => {
          touched.current = false;
          setView(fitView(content, frame));
        }, [content, frame]);
        const actual = (0, import_react6.useCallback)(() => apply((v) => zoomAt(v, 1, frame.width / 2, frame.height / 2)), [apply, frame]);
        (0, import_react6.useEffect)(() => {
          const el = stage.current;
          const onWheel = (e) => {
            e.preventDefault();
            const r = el.getBoundingClientRect();
            if (e.ctrlKey || e.metaKey) {
              zoomBy(wheelFactor(e.deltaY, e.deltaMode), e.clientX - r.left, e.clientY - r.top);
            } else {
              const k = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? r.height : 1;
              apply((v) => ({ ...v, x: v.x - e.deltaX * k, y: v.y - e.deltaY * k }));
            }
          };
          el.addEventListener("wheel", onWheel, { passive: false });
          return () => el.removeEventListener("wheel", onWheel);
        }, [zoomBy, apply]);
        const onPointerDown = (e) => {
          if (e.button !== 0 && e.pointerType === "mouse") return;
          e.preventDefault();
          stage.current.focus({ preventScroll: true });
          stage.current.setPointerCapture?.(e.pointerId);
          pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          gesture.current = null;
        };
        const onPointerMove = (e) => {
          const map = pointers.current;
          if (!map.has(e.pointerId)) return;
          const prev = [...map.values()];
          map.set(e.pointerId, { x: e.clientX, y: e.clientY });
          const now = [...map.values()];
          const r = stage.current.getBoundingClientRect();
          if (now.length === 1) {
            const dx = now[0].x - prev[0].x;
            const dy = now[0].y - prev[0].y;
            if (dx || dy) apply((v) => ({ ...v, x: v.x + dx, y: v.y + dy }));
          } else if (now.length >= 2) {
            const dist = (p) => Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
            const mid = (p) => ({ x: (p[0].x + p[1].x) / 2 - r.left, y: (p[0].y + p[1].y) / 2 - r.top });
            const d0 = dist(prev);
            const d1 = dist(now);
            const m0 = mid(prev);
            const m1 = mid(now);
            apply((v) => {
              const z = d0 > 0 ? zoomAt(v, v.scale * (d1 / d0), m1.x, m1.y) : v;
              return { ...z, x: z.x + (m1.x - m0.x), y: z.y + (m1.y - m0.y) };
            });
          }
        };
        const onPointerUp = (e) => {
          pointers.current.delete(e.pointerId);
        };
        const onDoubleClick = (e) => {
          const r = stage.current.getBoundingClientRect();
          zoomBy(e.shiftKey ? 1 / 2 : 2, e.clientX - r.left, e.clientY - r.top);
        };
        const onKeyDown = (e) => {
          if (e.key === "Escape") {
            e.preventDefault();
            e.stopPropagation();
            onClose();
            return;
          }
          if (e.key === "Tab") {
            const items = [...dialog.current.querySelectorAll('button,[tabindex="0"]')].filter((el) => !el.disabled);
            if (items.length === 0) return;
            const first = items[0];
            const last = items[items.length - 1];
            if (e.shiftKey && document.activeElement === first) {
              e.preventDefault();
              last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
              e.preventDefault();
              first.focus();
            }
            return;
          }
          if (e.target !== stage.current) return;
          const PAN = e.shiftKey ? 160 : 48;
          const keys = {
            "+": () => zoomBy(STEP),
            "=": () => zoomBy(STEP),
            "-": () => zoomBy(1 / STEP),
            "_": () => zoomBy(1 / STEP),
            0: fit,
            1: actual,
            ArrowLeft: () => apply((v) => ({ ...v, x: v.x + PAN })),
            ArrowRight: () => apply((v) => ({ ...v, x: v.x - PAN })),
            ArrowUp: () => apply((v) => ({ ...v, y: v.y + PAN })),
            ArrowDown: () => apply((v) => ({ ...v, y: v.y - PAN }))
          };
          const fn = keys[e.key];
          if (fn) {
            e.preventDefault();
            fn();
          }
        };
        const [menuOpen, setMenuOpen] = (0, import_react6.useState)(false);
        const saveButton = (0, import_react6.useRef)(null);
        const closeMenu = (0, import_react6.useCallback)((refocus) => {
          setMenuOpen(false);
          if (refocus) saveButton.current?.focus();
        }, []);
        const percent = view ? Math.round(view.scale * 100) : 100;
        return (0, import_react_dom2.createPortal)(
          /* @__PURE__ */ import_react6.default.createElement("div", { className: "dshm-viewer", ref: dialog, role: "dialog", "aria-modal": "true", "aria-label": title, onKeyDown }, /* @__PURE__ */ import_react6.default.createElement("div", { className: "dshm-vbar" }, /* @__PURE__ */ import_react6.default.createElement("span", { className: "dshm-vtitle", title: heading }, heading), /* @__PURE__ */ import_react6.default.createElement("div", { className: "dshm-vtools" }, /* @__PURE__ */ import_react6.default.createElement(IconButton, { icon: "zoomOut", label: t("viewer.zoomOut"), onClick: () => zoomBy(1 / STEP) }), /* @__PURE__ */ import_react6.default.createElement("button", { type: "button", className: "dshm-zoom", onClick: actual, title: t("viewer.actual"), "aria-label": `${t("viewer.actual")}, ${percent}%` }, percent, "%"), /* @__PURE__ */ import_react6.default.createElement(IconButton, { icon: "zoomIn", label: t("viewer.zoomIn"), onClick: () => zoomBy(STEP) }), /* @__PURE__ */ import_react6.default.createElement(IconButton, { icon: "fit", label: t("viewer.fit"), onClick: fit }), /* @__PURE__ */ import_react6.default.createElement("span", { className: "dshm-vsep", "aria-hidden": "true" }), /* @__PURE__ */ import_react6.default.createElement(IconButton, { icon: "download", label: t("action.saveMenu"), buttonRef: saveButton, haspopup: "menu", expanded: menuOpen, onClick: () => setMenuOpen((o) => !o) }), /* @__PURE__ */ import_react6.default.createElement(IconButton, { icon: "x", label: t("viewer.close"), onClick: onClose }))), /* @__PURE__ */ import_react6.default.createElement(
            "div",
            {
              className: "dshm-stage",
              ref: stage,
              tabIndex: 0,
              role: "application",
              "aria-roledescription": title,
              "aria-describedby": helpId,
              style: { background },
              onPointerDown,
              onPointerMove,
              onPointerUp,
              onPointerCancel: onPointerUp,
              onDoubleClick
            },
            view ? /* @__PURE__ */ import_react6.default.createElement("div", { className: "dshm-canvas", style: { width: content.width, height: content.height, transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})` } }, /* @__PURE__ */ import_react6.default.createElement(ShadowSvg, { svg: result.svg })) : null
          ), /* @__PURE__ */ import_react6.default.createElement("p", { className: "dshm-vhelp", id: helpId }, t("viewer.help")), menuOpen ? /* @__PURE__ */ import_react6.default.createElement(SaveMenu, { anchor: saveButton, items: saveItems, onClose: closeMenu, label: t("action.saveMenu") }) : null),
          document.body
        );
      }
      function useDiagram(renderer, code, palette, active) {
        const [state, setState] = (0, import_react6.useState)({ status: "idle", result: null, error: null });
        const [attempt, setAttempt] = (0, import_react6.useState)(0);
        (0, import_react6.useEffect)(() => {
          if (!active) return void 0;
          let alive = true;
          setState((s) => ({ status: s.result ? "refreshing" : "loading", result: s.result, error: null }));
          renderer.render(code, palette).then(
            (result) => {
              if (alive) setState({ status: "ok", result, error: null });
            },
            (error) => {
              if (alive) setState({ status: error?.code === "LOAD" ? "loadFailed" : "error", result: null, error });
            }
          );
          return () => {
            alive = false;
          };
        }, [renderer, code, palette, active, attempt]);
        const retry = (0, import_react6.useCallback)(() => setAttempt((n) => n + 1), []);
        return [state, retry];
      }
      function MermaidCard({ code, renderer, paletteStore, t: rawT, fallback }) {
        const t = (0, import_react6.useMemo)(() => translator(rawT), [rawT]);
        const palette = (0, import_react6.useSyncExternalStore)(paletteStore.subscribe, paletteStore.getSnapshot);
        const root = (0, import_react6.useRef)(null);
        const body = (0, import_react6.useRef)(null);
        const seen = useSeen(root);
        const [mode, setMode] = (0, import_react6.useState)("diagram");
        const [state, retry] = useDiagram(renderer, code, palette, seen);
        const [flash, showFlash] = useFlash();
        const [menuOpen, setMenuOpen] = (0, import_react6.useState)(false);
        const [viewerOpen, setViewerOpen] = (0, import_react6.useState)(false);
        const saveButton = (0, import_react6.useRef)(null);
        const scroller = (0, import_react6.useRef)(null);
        const available = useWidth(body, state.status === "loadFailed");
        const kind = (0, import_react6.useMemo)(() => detectKind(code), [code]);
        const kindLabel = t(`kind.${kind}`);
        const result = state.result;
        const failure = state.status === "error" ? describeError(state.error) : null;
        const tooBig = state.error?.code === "TOO_BIG";
        const stem = (0, import_react6.useMemo)(() => fileStem2(code, kind), [code, kind]);
        const onCopy = async () => {
          try {
            await copyText2(code);
            showFlash(t("action.copied"));
          } catch {
            showFlash(t("action.copyFailed"), "bad");
          }
        };
        const fileSvg = () => standaloneSvg(result.svg, { width: result.width, height: result.height, background: palette.surface });
        const saveItems = result ? [
          { id: "copy-png", icon: "image", label: t("action.copyImage"), run: async () => {
            try {
              await copyPng(pngBlob(fileSvg(), { ...result, background: palette.surface }));
              showFlash(t("action.imageCopied"));
            } catch {
              showFlash(t("action.copyFailed"), "bad");
            }
          } },
          { id: "svg", icon: "fileCode", label: t("action.saveSvg"), run: () => {
            try {
              saveBlob(new Blob([fileSvg()], { type: "image/svg+xml" }), `${stem}.svg`);
              showFlash(t("action.saved", { name: `${stem}.svg` }));
            } catch {
              showFlash(t("action.saveFailed"), "bad");
            }
          } },
          { id: "png", icon: "fileImage", label: t("action.savePng"), run: async () => {
            try {
              saveBlob(await pngBlob(fileSvg(), { ...result, background: palette.surface }), `${stem}.png`);
              showFlash(t("action.saved", { name: `${stem}.png` }));
            } catch {
              showFlash(t("action.saveFailed"), "bad");
            }
          } },
          { id: "mmd", icon: "fileDown", label: t("action.saveSource"), run: () => {
            try {
              saveBlob(new Blob([code], { type: "text/plain;charset=utf-8" }), `${stem}.mmd`);
              showFlash(t("action.saved", { name: `${stem}.mmd` }));
            } catch {
              showFlash(t("action.saveFailed"), "bad");
            }
          } }
        ] : [];
        const closeMenu = (0, import_react6.useCallback)((refocus) => {
          setMenuOpen(false);
          if (refocus) saveButton.current?.focus();
        }, []);
        const centered = (0, import_react6.useRef)(null);
        (0, import_react6.useLayoutEffect)(() => {
          const el = scroller.current;
          if (!el || !result || centered.current === result.svg) return;
          if (el.scrollWidth > el.clientWidth + 1) el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
          centered.current = result.svg;
        }, [result]);
        if (state.status === "loadFailed") {
          return /* @__PURE__ */ import_react6.default.createElement("div", { className: "dshm-fallback", ref: root }, /* @__PURE__ */ import_react6.default.createElement("div", { className: "dshm-notice", role: "status" }, /* @__PURE__ */ import_react6.default.createElement(Icon, { name: "alert" }), /* @__PURE__ */ import_react6.default.createElement("span", null, t("state.loadFailed")), /* @__PURE__ */ import_react6.default.createElement("button", { type: "button", className: "dshm-textbtn", onClick: retry }, t("state.retry"))), fallback);
        }
        const showDiagram = mode === "diagram";
        const width = result ? inlineWidth(result.width, available) : 0;
        const label = kindLabel;
        return /* @__PURE__ */ import_react6.default.createElement("div", { className: "md-code-block dshm", ref: root, "data-mode": mode, "data-status": state.status }, /* @__PURE__ */ import_react6.default.createElement("div", { className: "dshm-banner" }, /* @__PURE__ */ import_react6.default.createElement("span", { className: "dshm-kind" }, /* @__PURE__ */ import_react6.default.createElement(Icon, { name: "workflow" }), /* @__PURE__ */ import_react6.default.createElement("span", { className: "dshm-kind-text", title: label }, label)), /* @__PURE__ */ import_react6.default.createElement("div", { className: "dshm-actions" }, /* @__PURE__ */ import_react6.default.createElement("div", { className: "dshm-seg", role: "group", "aria-label": t("view.group") }, /* @__PURE__ */ import_react6.default.createElement("button", { type: "button", "aria-pressed": showDiagram, onClick: () => setMode("diagram") }, t("view.diagram")), /* @__PURE__ */ import_react6.default.createElement("button", { type: "button", "aria-pressed": !showDiagram, onClick: () => setMode("code") }, t("view.code"))), /* @__PURE__ */ import_react6.default.createElement(IconButton, { icon: flash && flash.text === t("action.copied") ? "check" : "copy", label: t("action.copy"), onClick: onCopy }), result ? /* @__PURE__ */ import_react6.default.createElement(import_react6.default.Fragment, null, /* @__PURE__ */ import_react6.default.createElement(IconButton, { icon: "download", label: t("action.saveMenu"), buttonRef: saveButton, haspopup: "menu", expanded: menuOpen, onClick: () => setMenuOpen((o) => !o) }), /* @__PURE__ */ import_react6.default.createElement(IconButton, { icon: "expand", label: t("action.expand"), onClick: () => setViewerOpen(true) })) : null), /* @__PURE__ */ import_react6.default.createElement("span", { className: `dshm-flash${flash ? " is-on" : ""}`, "data-tone": flash?.tone, role: "status", "aria-live": "polite" }, flash?.text ?? "")), /* @__PURE__ */ import_react6.default.createElement("div", { className: "dshm-body", ref: body }, !showDiagram ? /* @__PURE__ */ import_react6.default.createElement(CodeView, { code, errorLine: failure?.line ?? null, t }) : result ? /* @__PURE__ */ import_react6.default.createElement("div", { className: "dshm-scroll", ref: scroller, tabIndex: width > available + 1 ? 0 : void 0 }, /* @__PURE__ */ import_react6.default.createElement(
          "div",
          {
            className: "dshm-figure",
            role: "button",
            tabIndex: 0,
            "aria-label": `${t("a11y.diagram", { kind: kindLabel })} ${t("a11y.openHint")}`,
            onClick: () => setViewerOpen(true),
            onKeyDown: (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setViewerOpen(true);
              }
            }
          },
          /* @__PURE__ */ import_react6.default.createElement(ShadowSvg, { svg: result.svg, style: { width: width || void 0 } })
        )) : state.status === "error" ? /* @__PURE__ */ import_react6.default.createElement("div", { className: "dshm-error", role: "alert" }, /* @__PURE__ */ import_react6.default.createElement("div", { className: "dshm-error-head" }, /* @__PURE__ */ import_react6.default.createElement(Icon, { name: "alert" }), /* @__PURE__ */ import_react6.default.createElement("strong", null, t("error.title")), failure?.line ? /* @__PURE__ */ import_react6.default.createElement("span", { className: "dshm-error-line" }, t("error.line", { line: failure.line })) : null), tooBig ? /* @__PURE__ */ import_react6.default.createElement("p", null, t("error.tooBig", { max: MAX_TEXT.toLocaleString() })) : /* @__PURE__ */ import_react6.default.createElement(import_react6.default.Fragment, null, failure?.summary ? /* @__PURE__ */ import_react6.default.createElement("p", { className: "dshm-error-msg" }, failure.summary) : null, /* @__PURE__ */ import_react6.default.createElement("p", { className: "dshm-error-hint" }, t("error.hint"))), /* @__PURE__ */ import_react6.default.createElement(CodeView, { code, errorLine: failure?.line ?? null, t })) : /* @__PURE__ */ import_react6.default.createElement("div", { className: "dshm-loading", role: "status", style: { minHeight: Math.min(420, Math.max(96, String(code).split("\n").length * 22)) } }, /* @__PURE__ */ import_react6.default.createElement("span", null, t("state.loading")))), menuOpen && result ? /* @__PURE__ */ import_react6.default.createElement(SaveMenu, { anchor: saveButton, items: saveItems, onClose: closeMenu, label: t("action.saveMenu") }) : null, viewerOpen && result ? /* @__PURE__ */ import_react6.default.createElement(
          Viewer,
          {
            result,
            title: t("viewer.title", { kind: kindLabel }),
            heading: kindLabel,
            t,
            background: palette.surface,
            onClose: () => setViewerOpen(false),
            saveItems
          }
        ) : null);
      }
      function createFenceLayer({ renderer, paletteStore }) {
        return function MermaidFenceLayer(props) {
          const { code, streaming, children, t } = props;
          if (streaming) return children ?? null;
          return /* @__PURE__ */ import_react6.default.createElement(MermaidCard, { code, renderer, paletteStore, t, fallback: children });
        };
      }
      
      // src/mermaid/style.css
      var style_default = '/* DSH Mermaid 카드. 겉틀은 DSH 코드 블록(배경·머리 줄·모서리)과 같은 토큰을 쓴다. */\n.dshm {\n  --dshm-radius: var(--dsw-radius-lg, 12px);\n  --dshm-bg: var(--dsw-alias-markdown-code-block, rgb(249, 250, 251));\n  --dshm-banner: var(--dsw-alias-markdown-code-block-banner, rgb(249, 250, 251));\n  --dshm-text: var(--dsw-alias-label-primary, rgb(15, 17, 21));\n  --dshm-muted: var(--dsw-alias-label-secondary, rgb(97, 102, 107));\n  --dshm-faint: var(--dsw-alias-label-tertiary, rgb(129, 133, 140));\n  --dshm-line: var(--dsw-alias-border-l2, rgba(0, 0, 0, .1));\n  --dshm-hover: var(--dsw-alias-interactive-bg-hover, rgba(38, 49, 72, .06));\n  --dshm-accent: var(--dsw-alias-state-business-primary, rgb(65, 118, 230));\n  --dshm-accent-soft: var(--dsw-alias-state-business-tertiary, rgb(228, 237, 253));\n  --dshm-error: var(--dsw-alias-state-error-primary, rgb(236, 19, 19));\n  --dshm-focus: var(--dsw-focus-ring-color, var(--dshm-accent));\n  --dshm-mono: var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace);\n  --dshm-btn: 28px;\n  position: relative;\n  margin: 16px 0;\n  color: var(--dshm-text);\n  background: var(--dshm-bg);\n  border-radius: var(--dshm-radius);\n  word-break: keep-all;\n  overflow-wrap: anywhere;\n}\n.dshm *, .dshm *::before, .dshm *::after { box-sizing: border-box; }\n.dshm .dshm-icon, .dshm-viewer .dshm-icon, .dshm-menu .dshm-icon, .dshm-fallback .dshm-icon { width: 16px; height: 16px; flex: none; display: block; }\n\n/* 광학 보정: 같은 줄 아이콘의 보이는 크기·중심을 맞춘다(measure-icon-optics.mjs로 잼).\n   상자(16px)는 그대로 두고 안쪽 그림만 키우거나 줄이며, 선 굵기는 2 ÷ 배율로 되돌려 화면에서 같은 굵기로 보이게 한다. */\n.dshm-icon > g { transform-box: view-box; transform-origin: 50% 50%; }\n.dshm-icon[data-icon="copy"] > g { transform: scale(.9); stroke-width: 2.222; }\n.dshm-icon[data-icon="download"] > g { transform: scale(1.1); stroke-width: 1.818; }\n.dshm-icon[data-icon="expand"] > g { transform: scale(1.17); stroke-width: 1.709; }\n.dshm-vtools .dshm-icon[data-icon="download"] > g { transform: scale(1.04); stroke-width: 1.923; }\n.dshm-icon[data-icon="fit"] > g { transform: scale(.87); stroke-width: 2.299; }\n.dshm-icon[data-icon="x"] > g { transform: scale(1.21); stroke-width: 1.653; }\n\n/* 머리 줄 */\n.dshm-banner {\n  position: relative;\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  min-height: 40px;\n  padding: 6px 6px 6px 14px;\n  background: var(--dshm-banner);\n  border-top-left-radius: var(--dshm-radius);\n  border-top-right-radius: var(--dshm-radius);\n  font: 12px/18px var(--dsw-font-family, system-ui, sans-serif);\n}\n.dshm-kind {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  min-width: 0;\n  flex: 1 1 auto;\n  color: var(--dshm-muted);\n}\n.dshm-kind .dshm-icon { width: 14px; height: 14px; color: var(--dshm-accent); }\n.dshm-kind-text { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.dshm-actions { display: flex; align-items: center; gap: 2px; flex: none; }\n\n.dshm-btn, .dshm-seg button, .dshm-zoom, .dshm-textbtn {\n  font: inherit;\n  color: var(--dshm-muted);\n  background: transparent;\n  border: 0;\n  margin: 0;\n  cursor: pointer;\n  -webkit-tap-highlight-color: transparent;\n}\n.dshm-btn {\n  position: relative;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  width: var(--dshm-btn);\n  height: var(--dshm-btn);\n  padding: 0;\n  border-radius: 7px;\n}\n.dshm-btn:hover, .dshm-seg button:hover, .dshm-zoom:hover, .dshm-textbtn:hover { color: var(--dshm-text); background: var(--dshm-hover); }\n.dshm-btn[aria-expanded="true"] { color: var(--dshm-text); background: var(--dshm-hover); }\n.dshm-btn:focus-visible, .dshm-seg button:focus-visible, .dshm-zoom:focus-visible, .dshm-textbtn:focus-visible,\n.dshm-figure:focus-visible, .dshm-code:focus-visible, .dshm-scroll:focus-visible, .dshm-menuitem:focus-visible, .dshm-stage:focus-visible {\n  outline: 2px solid var(--dshm-focus);\n  outline-offset: 1px;\n}\n\n/* 그림 | 코드 */\n.dshm-seg {\n  display: inline-grid;\n  grid-template-columns: 1fr 1fr;\n  gap: 2px;\n  padding: 2px;\n  margin-right: 2px;\n  border-radius: 8px;\n  background: var(--dshm-hover);\n}\n.dshm-seg button {\n  min-width: 40px;\n  height: 24px;\n  padding: 0 8px;\n  border-radius: 6px;\n  font-size: 12px;\n  line-height: 24px;\n  white-space: nowrap;\n  text-align: center;\n}\n.dshm-seg button[aria-pressed="true"] {\n  color: var(--dshm-text);\n  background: var(--dshm-bg);\n  box-shadow: 0 0 0 .5px var(--dshm-line), 0 1px 2px rgba(0, 0, 0, .06);\n  font-weight: 600;\n}\n\n/* 잠깐 보이는 알림(복사했어요 등) */\n.dshm-flash {\n  position: absolute;\n  right: 8px;\n  top: calc(100% + 6px);\n  z-index: 3;\n  max-width: calc(100% - 16px);\n  padding: 4px 10px;\n  border-radius: 8px;\n  background: var(--dsw-alias-hovercard-bg, rgb(44, 44, 46));\n  color: var(--dsw-alias-hovercard-label-primary, #fff);\n  font: 12px/18px var(--dsw-font-family, system-ui, sans-serif);\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  pointer-events: none;\n  opacity: 0;\n  transform: translateY(-2px);\n}\n.dshm-flash.is-on { opacity: 1; transform: none; }\n.dshm-flash[data-tone="bad"] { background: var(--dshm-error); color: #fff; }\n.dshm-flash:empty { padding: 0; }\n\n/* 본문 */\n.dshm-body {\n  border-bottom-left-radius: var(--dshm-radius);\n  border-bottom-right-radius: var(--dshm-radius);\n  min-width: 0;\n}\n.dshm-scroll {\n  overflow-x: auto;\n  overflow-y: hidden;\n  padding: 16px;\n  scrollbar-width: thin;\n  scrollbar-color: var(--dsw-alias-scrollbar-bg-l1, var(--dshm-line)) transparent;\n  overscroll-behavior-x: contain;\n}\n.dshm-figure {\n  display: flex;\n  justify-content: center;\n  min-width: min-content;\n  border-radius: 8px;\n  cursor: zoom-in;\n  outline-offset: 4px;\n}\n.dshm-figure > div { flex: none; max-width: none; }\n\n.dshm-loading {\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  padding: 16px;\n  color: var(--dshm-muted);\n  font: 13px/20px var(--dsw-font-family, system-ui, sans-serif);\n}\n@media (prefers-reduced-motion: no-preference) {\n  .dshm-loading span { animation: dshm-pulse 1.4s ease-in-out infinite; }\n  .dshm-flash { transition: opacity .15s ease, transform .15s ease; }\n  .dshm[data-status="refreshing"] .dshm-figure { transition: opacity .2s ease; opacity: .55; }\n}\n@keyframes dshm-pulse { 50% { opacity: .45; } }\n\n/* 원문 보기 */\n.dshm-code {\n  margin: 0;\n  padding: 12px 0 16px;\n  overflow-x: auto;\n  font: var(--dsw-font-markdown-code-block, 13px/22px var(--dshm-mono));\n  font-family: var(--dshm-mono);\n  color: var(--dshm-text);\n  background: transparent;\n  white-space: pre;\n  tab-size: 4;\n  scrollbar-width: thin;\n  scrollbar-color: var(--dsw-alias-scrollbar-bg-l1, var(--dshm-line)) transparent;\n  word-break: normal;\n  overflow-wrap: normal;\n}\n.dshm-code code { display: block; min-width: max-content; font: inherit; background: none; padding: 0; }\n.dshm-line { display: block; padding: 0 16px 0 0; }\n.dshm-ln {\n  display: inline-block;\n  box-sizing: content-box;\n  width: var(--dshm-gutter, 2ch);\n  padding: 0 12px 0 16px;\n  text-align: right;\n  color: var(--dshm-faint);\n  user-select: none;\n}\n.dshm-line[data-bad] {\n  background: color-mix(in srgb, var(--dshm-error) 12%, transparent);\n  box-shadow: inset 3px 0 0 var(--dshm-error);\n}\n.dshm-line[data-bad] .dshm-ln { color: var(--dshm-text); font-weight: 600; }\n.dshm-sr {\n  position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0;\n}\n\n/* 오류 */\n.dshm-error { padding: 14px 0 0; }\n.dshm-error > p, .dshm-error-head { margin: 0 16px; }\n.dshm-error-head { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; color: var(--dshm-text); font-size: 14px; line-height: 22px; }\n.dshm-error-head .dshm-icon { color: var(--dshm-error); }\n.dshm-error-head strong { font-weight: 600; }\n.dshm-error-line { color: var(--dshm-muted); font-size: 12px; }\n.dshm-error-msg {\n  margin-top: 6px !important;\n  font: 12px/18px var(--dshm-mono);\n  color: var(--dshm-muted);\n  word-break: break-word;\n}\n.dshm-error-hint { margin-top: 4px !important; font-size: 13px; line-height: 20px; color: var(--dshm-muted); }\n.dshm-error .dshm-code { margin-top: 10px; border-top: .5px solid var(--dshm-line); }\n\n/* 본체를 못 불러왔을 때 */\n.dshm-fallback { margin: 16px 0; }\n.dshm-fallback .md-code-block { margin-top: 8px; }\n.dshm-notice {\n  display: flex; align-items: center; gap: 8px; flex-wrap: wrap;\n  color: var(--dsw-alias-label-secondary, rgb(97, 102, 107));\n  font: 13px/20px var(--dsw-font-family, system-ui, sans-serif);\n  word-break: keep-all;\n}\n.dshm-notice .dshm-icon { color: var(--dsw-alias-state-warn-primary, #d98a00); }\n.dshm-textbtn { padding: 2px 8px; border-radius: 6px; color: var(--dsw-alias-state-business-primary, rgb(65, 118, 230)); }\n\n/* 저장 메뉴 */\n.dshm-menu {\n  position: fixed;\n  z-index: 2147483001;\n  min-width: 200px;\n  max-width: calc(100vw - 16px);\n  padding: 4px;\n  border-radius: 10px;\n  background: var(--dsw-specific-menu, var(--dsw-alias-bg-layer-2, #fff));\n  color: var(--dsw-alias-label-primary, rgb(15, 17, 21));\n  box-shadow: var(--dsw-shadow-lv3, 0 12px 32px rgba(0, 0, 0, .18)), 0 0 0 .5px var(--dsw-alias-border-l2, rgba(0, 0, 0, .1));\n  font: 13px/20px var(--dsw-font-family, system-ui, sans-serif);\n  word-break: keep-all;\n}\n.dshm-menuitem {\n  display: flex; align-items: center; gap: 10px;\n  width: 100%;\n  min-height: 32px;\n  padding: 6px 10px;\n  border: 0; border-radius: 7px;\n  background: transparent; color: inherit; font: inherit; text-align: left;\n  white-space: nowrap;\n  cursor: pointer;\n}\n.dshm-menuitem .dshm-icon { color: var(--dsw-alias-label-secondary, rgb(97, 102, 107)); }\n.dshm-menuitem:hover, .dshm-menuitem:focus-visible { background: var(--dsw-alias-interactive-bg-hover, rgba(38, 49, 72, .06)); }\n.dshm-menuitem:focus-visible { outline-offset: -2px; }\n\n/* 전체 화면 */\n.dshm-viewer {\n  position: fixed;\n  inset: 0;\n  z-index: 2147483000;\n  display: flex;\n  flex-direction: column;\n  background: var(--dsw-alias-bg-base, #fff);\n  color: var(--dsw-alias-label-primary, rgb(15, 17, 21));\n  font: 13px/20px var(--dsw-font-family, system-ui, sans-serif);\n  word-break: keep-all;\n  --dshm-hover: var(--dsw-alias-interactive-bg-hover, rgba(38, 49, 72, .06));\n  --dshm-text: var(--dsw-alias-label-primary, rgb(15, 17, 21));\n  --dshm-muted: var(--dsw-alias-label-secondary, rgb(97, 102, 107));\n  --dshm-focus: var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary, rgb(65, 118, 230)));\n  --dshm-btn: 32px;\n}\n.dshm-vbar {\n  display: flex; align-items: center; gap: 12px;\n  min-height: 52px;\n  padding: 8px 10px 8px 18px;\n  border-bottom: .5px solid var(--dsw-alias-border-l2, rgba(0, 0, 0, .1));\n}\n.dshm-vtitle { flex: 1 1 auto; min-width: 0; font-weight: 600; font-size: 14px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\n.dshm-vtools { display: flex; align-items: center; gap: 2px; flex: none; }\n.dshm-vsep { width: .5px; height: 18px; margin: 0 6px; background: var(--dsw-alias-border-l2, rgba(0, 0, 0, .1)); }\n.dshm-zoom {\n  min-width: 56px; height: 32px; padding: 0 6px; border-radius: 7px;\n  font-variant-numeric: tabular-nums; font-size: 12px; text-align: center;\n}\n.dshm-stage {\n  position: relative;\n  flex: 1 1 auto;\n  overflow: hidden;\n  touch-action: none;\n  user-select: none;\n  -webkit-user-select: none;\n  cursor: grab;\n  outline-offset: -2px;\n}\n.dshm-stage:active { cursor: grabbing; }\n.dshm-canvas { position: absolute; left: 0; top: 0; transform-origin: 0 0; }\n.dshm-canvas > div { width: 100%; height: 100%; }\n.dshm-vhelp {\n  margin: 0;\n  padding: 8px 18px calc(8px + env(safe-area-inset-bottom, 0px));\n  border-top: .5px solid var(--dsw-alias-border-l2, rgba(0, 0, 0, .1));\n  color: var(--dsw-alias-label-secondary, rgb(97, 102, 107));\n  font-size: 12px; line-height: 18px;\n  text-align: center;\n}\n/* 좁은 화면: 배율 글자 버튼과 구분선을 빼서 도구 줄이 화면 안에 들어가게 한다(배율은 버튼·키로 그대로 바꿀 수 있음). */\n@media (max-width: 420px) {\n  .dshm-viewer .dshm-zoom, .dshm-viewer .dshm-vsep { display: none; }\n  .dshm-vbar { padding-left: 14px; gap: 8px; }\n}\n\n/* 손가락으로 누르는 화면: 누를 자리 44px */\n@media (pointer: coarse) {\n  .dshm { --dshm-btn: 44px; }\n  .dshm-viewer { --dshm-btn: 44px; }\n  .dshm-seg button { height: 44px; line-height: 44px; min-width: 52px; }\n  .dshm-banner { min-height: 60px; }\n  .dshm-zoom { height: 44px; }\n  .dshm-menuitem { min-height: 44px; }\n  .dshm-textbtn { min-height: 44px; }\n  .dshm-vhelp { display: none; }\n}\n@media (forced-colors: active) {\n  .dshm-seg button[aria-pressed="true"] { outline: 2px solid CanvasText; }\n  .dshm-line[data-bad] { outline: 1px solid CanvasText; }\n}\n';
      
      // src/markdown-card/ui.jsx
      var import_react7 = __toESM(require("react"), 1);
      var MARKDOWN_CARD_NS = "dsh-markdown-card";
      var MARKDOWN_LANGS = ["markdown", "md"];
      var ko9 = {
        title: "마크다운",
        "view.group": "보기 전환",
        "view.preview": "미리 보기",
        "view.source": "원문",
        "action.copy": "마크다운 원문 복사",
        "action.copied": "복사했어요",
        "action.copyFailed": "복사하지 못했어요",
        "action.save": ".md 파일로 저장",
        "action.saved": "{name} 저장했어요",
        "action.saveFailed": "저장하지 못했어요"
      };
      var en9 = {
        title: "Markdown",
        "view.group": "View mode",
        "view.preview": "Preview",
        "view.source": "Source",
        "action.copy": "Copy markdown source",
        "action.copied": "Copied",
        "action.copyFailed": "Could not copy",
        "action.save": "Save as .md file",
        "action.saved": "Saved {name}",
        "action.saveFailed": "Could not save"
      };
      var zh9 = {
        title: "Markdown",
        "view.group": "视图模式",
        "view.preview": "预览",
        "view.source": "源码",
        "action.copy": "复制 Markdown 源码",
        "action.copied": "已复制",
        "action.copyFailed": "未能复制",
        "action.save": "保存为 .md 文件",
        "action.saved": "已保存 {name}",
        "action.saveFailed": "未能保存"
      };
      var ja9 = {
        title: "Markdown",
        "view.group": "表示切替",
        "view.preview": "プレビュー",
        "view.source": "ソース",
        "action.copy": "Markdown ソースをコピー",
        "action.copied": "コピーしました",
        "action.copyFailed": "コピーできませんでした",
        "action.save": ".md ファイルとして保存",
        "action.saved": "{name} を保存しました",
        "action.saveFailed": "保存できませんでした"
      };
      var es9 = {
        title: "Markdown",
        "view.group": "Modo de vista",
        "view.preview": "Vista previa",
        "view.source": "Código",
        "action.copy": "Copiar fuente Markdown",
        "action.copied": "Copiado",
        "action.copyFailed": "No se pudo copiar",
        "action.save": "Guardar como .md",
        "action.saved": "Se guardó {name}",
        "action.saveFailed": "No se pudo guardar"
      };
      var fr9 = {
        title: "Markdown",
        "view.group": "Mode d’affichage",
        "view.preview": "Aperçu",
        "view.source": "Source",
        "action.copy": "Copier la source Markdown",
        "action.copied": "Copié",
        "action.copyFailed": "Impossible de copier",
        "action.save": "Enregistrer en .md",
        "action.saved": "{name} enregistré",
        "action.saveFailed": "Impossible d’enregistrer"
      };
      var de9 = {
        title: "Markdown",
        "view.group": "Ansichtsmodus",
        "view.preview": "Vorschau",
        "view.source": "Quelltext",
        "action.copy": "Markdown-Quelltext kopieren",
        "action.copied": "Kopiert",
        "action.copyFailed": "Konnte nicht kopiert werden",
        "action.save": "Als .md-Datei speichern",
        "action.saved": "{name} gespeichert",
        "action.saveFailed": "Konnte nicht gespeichert werden"
      };
      var ru9 = {
        title: "Markdown",
        "view.group": "Режим просмотра",
        "view.preview": "Предпросмотр",
        "view.source": "Исходник",
        "action.copy": "Копировать исходник Markdown",
        "action.copied": "Скопировано",
        "action.copyFailed": "Не удалось скопировать",
        "action.save": "Сохранить как .md",
        "action.saved": "Сохранено: {name}",
        "action.saveFailed": "Не удалось сохранить"
      };
      var pt9 = {
        title: "Markdown",
        "view.group": "Modo de visualização",
        "view.preview": "Prévia",
        "view.source": "Código-fonte",
        "action.copy": "Copiar código Markdown",
        "action.copied": "Copiado",
        "action.copyFailed": "Não foi possível copiar",
        "action.save": "Salvar como arquivo .md",
        "action.saved": "{name} salvo",
        "action.saveFailed": "Não foi possível salvar"
      };
      var dictionaries9 = { ko: ko9, en: en9, zh: zh9, ja: ja9, es: es9, fr: fr9, de: de9, ru: ru9, pt: pt9 };
      var fill7 = (template, params) => String(template).replace(/\{(\w+)\}/g, (m, k) => params && k in params ? String(params[k]) : m);
      function createTranslator(rawT) {
        const lang = typeof document !== "undefined" ? String(document.documentElement?.lang || "ko").trim().toLowerCase().split(/[-_]/)[0] : "ko";
        const dict = dictionaries9[lang] ?? en9;
        return (key, params) => {
          let value;
          try {
            value = typeof rawT === "function" ? rawT(key, params) : void 0;
          } catch {
            value = void 0;
          }
          if (typeof value === "string" && value !== "" && value !== key && !value.endsWith(`.${key}`)) return fill7(value, params);
          return fill7(dict[key] ?? key, params);
        };
      }
      function CardIcon({ name }) {
        if (name === "markdown") {
          return /* @__PURE__ */ import_react7.default.createElement("svg", { className: "dshmdc-icon", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", focusable: "false" }, /* @__PURE__ */ import_react7.default.createElement("rect", { width: "20", height: "14", x: "2", y: "5", rx: "2" }), /* @__PURE__ */ import_react7.default.createElement("path", { d: "M6 15V9l3 3 3-3v6" }), /* @__PURE__ */ import_react7.default.createElement("path", { d: "M17 9v6" }), /* @__PURE__ */ import_react7.default.createElement("path", { d: "m14.5 12.5 2.5 2.5 2.5-2.5" }));
        }
        if (name === "check") {
          return /* @__PURE__ */ import_react7.default.createElement("svg", { className: "dshmdc-icon", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", focusable: "false" }, /* @__PURE__ */ import_react7.default.createElement("path", { d: "M20 6 9 17l-5-5" }));
        }
        if (name === "download") {
          return /* @__PURE__ */ import_react7.default.createElement("svg", { className: "dshmdc-icon", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", focusable: "false" }, /* @__PURE__ */ import_react7.default.createElement("path", { d: "M12 15V3" }), /* @__PURE__ */ import_react7.default.createElement("path", { d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" }), /* @__PURE__ */ import_react7.default.createElement("path", { d: "m7 10 5 5 5-5" }));
        }
        return /* @__PURE__ */ import_react7.default.createElement("svg", { className: "dshmdc-icon", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", focusable: "false" }, /* @__PURE__ */ import_react7.default.createElement("rect", { width: "14", height: "14", x: "8", y: "8", rx: "2", ry: "2" }), /* @__PURE__ */ import_react7.default.createElement("path", { d: "M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" }));
      }
      async function copyText3(text) {
        if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(text);
          return;
        }
        throw new Error("clipboard unavailable");
      }
      function downloadMarkdown(code, filename) {
        const blob = new Blob([String(code ?? "")], { type: "text/markdown;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1e3);
      }
      function MarkdownCard({ code, lang = "markdown", t: rawT }) {
        const t = (0, import_react7.useMemo)(() => createTranslator(rawT), [rawT]);
        const [mode, setMode] = (0, import_react7.useState)("preview");
        const [flash, setFlash] = (0, import_react7.useState)(null);
        const timer = (0, import_react7.useRef)(0);
        (0, import_react7.useEffect)(() => () => clearTimeout(timer.current), []);
        const showFlash = (0, import_react7.useCallback)((text, tone = "ok") => {
          clearTimeout(timer.current);
          setFlash({ text, tone });
          timer.current = setTimeout(() => setFlash(null), 1800);
        }, []);
        const filename = (0, import_react7.useMemo)(() => `${fileStem(code)}.md`, [code]);
        const onCopy = async () => {
          try {
            await copyText3(String(code ?? ""));
            showFlash(t("action.copied"), "ok");
          } catch {
            showFlash(t("action.copyFailed"), "bad");
          }
        };
        const onSave = () => {
          try {
            downloadMarkdown(code, filename);
            showFlash(t("action.saved", { name: filename }), "ok");
          } catch {
            showFlash(t("action.saveFailed"), "bad");
          }
        };
        const isPreview = mode === "preview";
        const copiedNow = flash?.text === t("action.copied");
        return /* @__PURE__ */ import_react7.default.createElement("div", { className: "md-code-block dshmdc", "data-plugin": MARKDOWN_CARD_NS, "data-mode": mode }, /* @__PURE__ */ import_react7.default.createElement("div", { className: "dshmdc-head" }, /* @__PURE__ */ import_react7.default.createElement("div", { className: "dshmdc-title" }, /* @__PURE__ */ import_react7.default.createElement(CardIcon, { name: "markdown" }), /* @__PURE__ */ import_react7.default.createElement("span", { className: "dshmdc-name" }, t("title")), /* @__PURE__ */ import_react7.default.createElement("span", { className: "dshmdc-lang" }, lang || "md")), /* @__PURE__ */ import_react7.default.createElement("div", { className: "dshmdc-actions" }, /* @__PURE__ */ import_react7.default.createElement("div", { className: "dshmdc-seg", role: "group", "aria-label": t("view.group") }, /* @__PURE__ */ import_react7.default.createElement("button", { type: "button", "aria-pressed": isPreview, onClick: () => setMode("preview") }, t("view.preview")), /* @__PURE__ */ import_react7.default.createElement("button", { type: "button", "aria-pressed": !isPreview, onClick: () => setMode("source") }, t("view.source"))), /* @__PURE__ */ import_react7.default.createElement(
          "button",
          {
            type: "button",
            className: "dshmdc-btn",
            "data-action": "copy",
            "aria-label": t("action.copy"),
            title: t("action.copy"),
            onClick: onCopy
          },
          /* @__PURE__ */ import_react7.default.createElement(CardIcon, { name: copiedNow ? "check" : "copy" })
        ), /* @__PURE__ */ import_react7.default.createElement(
          "button",
          {
            type: "button",
            className: "dshmdc-btn",
            "data-action": "save",
            "aria-label": t("action.save"),
            title: `${t("action.save")} (${filename})`,
            onClick: onSave
          },
          /* @__PURE__ */ import_react7.default.createElement(CardIcon, { name: "download" })
        )), /* @__PURE__ */ import_react7.default.createElement("span", { className: `dshmdc-flash${flash ? " is-on" : ""}`, "data-tone": flash?.tone, role: "status", "aria-live": "polite" }, flash?.text ?? "")), /* @__PURE__ */ import_react7.default.createElement("div", { className: "dshmdc-body" }, isPreview ? /* @__PURE__ */ import_react7.default.createElement(MarkdownDocument, { code }) : /* @__PURE__ */ import_react7.default.createElement("pre", { className: "dshmdc-source", tabIndex: 0 }, /* @__PURE__ */ import_react7.default.createElement("code", null, code))));
      }
      function createMarkdownFenceLayer() {
        const canClass = typeof import_react7.default.Component === "function" && !!import_react7.default.Component.prototype;
        const MarkdownBoundary = canClass ? class extends import_react7.default.Component {
          constructor(props) {
            super(props);
            this.state = { failed: false };
          }
          static getDerivedStateFromError() {
            return { failed: true };
          }
          componentDidCatch(error) {
            console.warn("[dsh-markdown] 마크다운 카드를 그리지 못해 원래 코드 블록을 보여 줘요", error);
          }
          render() {
            return this.state.failed ? this.props.fallback : this.props.children;
          }
        } : ({ children }) => children;
        return function MarkdownFenceLayer(props) {
          const { lang, code, streaming, children, t } = props;
          if (streaming) return children ?? null;
          return /* @__PURE__ */ import_react7.default.createElement(MarkdownBoundary, { fallback: children ?? null }, /* @__PURE__ */ import_react7.default.createElement(MarkdownCard, { code, lang, t }));
        };
      }
      
      // src/markdown-card/style.css
      var style_default2 = '/* 채팅 답의 markdown / md 코드 블록 카드 */\n.dshmdc {\n  --dshmdc-fg: var(--dsw-alias-label-primary, #1f2329);\n  --dshmdc-muted: var(--dsw-alias-label-secondary, #5a6270);\n  --dshmdc-border: var(--dsw-alias-border-l2, rgba(15, 23, 42, .12));\n  --dshmdc-bg: var(--dsw-alias-bg-layer-1, #ffffff);\n  --dshmdc-head-bg: var(--dsw-alias-bg-layer-2, #f6f8fa);\n  --dshmdc-code-bg: var(--dsw-alias-bg-layer-2, rgba(15, 23, 42, .055));\n  --dshmdc-hover: var(--dsw-alias-interactive-bg-hover, rgba(38, 49, 72, .07));\n  --dshmdc-accent: var(--dsw-alias-state-business-primary, #3d7be0);\n  --dshmdc-accent-soft: rgba(61, 123, 224, .12);\n  --dshmdc-bad: #c9372c;\n  container-type: inline-size;\n  box-sizing: border-box;\n  margin: 0;\n  border: 1px solid var(--dshmdc-border);\n  border-radius: var(--dsw-radius-lg, 12px);\n  background: var(--dshmdc-bg);\n  color: var(--dshmdc-fg);\n  font-family: var(--dsw-font-family, -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Segoe UI", sans-serif);\n  word-break: keep-all;\n  overflow: hidden;\n  text-align: left;\n}\n\nbody[data-ds-dark-theme] .dshmdc {\n  --dshmdc-fg: var(--dsw-alias-label-primary, #eef1f4);\n  --dshmdc-muted: var(--dsw-alias-label-secondary, #a6adb7);\n  --dshmdc-border: var(--dsw-alias-border-l2, rgba(255, 255, 255, .12));\n  --dshmdc-bg: var(--dsw-alias-bg-layer-1, #181b20);\n  --dshmdc-head-bg: var(--dsw-alias-bg-layer-2, #20242b);\n  --dshmdc-code-bg: var(--dsw-alias-bg-layer-2, rgba(255, 255, 255, .08));\n  --dshmdc-hover: var(--dsw-alias-interactive-bg-hover, rgba(255, 255, 255, .1));\n  --dshmdc-accent: var(--dsw-alias-state-business-primary, #6cb6ff);\n  --dshmdc-accent-soft: rgba(108, 182, 255, .18);\n  --dshmdc-bad: #ff7b72;\n}\n\n.dshmdc *, .dshmdc *::before, .dshmdc *::after {\n  box-sizing: border-box;\n}\n\n.dshmdc-head {\n  position: relative;\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  min-height: 40px;\n  padding: 6px 8px 6px 12px;\n  background: var(--dshmdc-head-bg);\n  border-bottom: 1px solid var(--dshmdc-border);\n}\n\n.dshmdc-title {\n  display: flex;\n  align-items: center;\n  gap: 7px;\n  min-width: 0;\n}\n\n.dshmdc-title > .dshmdc-icon {\n  color: var(--dshmdc-accent);\n}\n\n.dshmdc-icon {\n  display: block;\n  width: 16px;\n  height: 16px;\n  flex: none;\n}\n\n.dshmdc-name {\n  font-size: 13px;\n  font-weight: 600;\n  line-height: 20px;\n  white-space: nowrap;\n  color: var(--dshmdc-fg);\n}\n\n.dshmdc-lang {\n  flex: none;\n  padding: 0 6px;\n  border-radius: 4px;\n  background: var(--dshmdc-code-bg);\n  color: var(--dshmdc-muted);\n  font: 500 11px/18px var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace);\n  white-space: nowrap;\n}\n\n.dshmdc-actions {\n  display: flex;\n  align-items: center;\n  gap: 4px;\n  flex: none;\n}\n\n.dshmdc-seg {\n  display: inline-flex;\n  padding: 2px;\n  border-radius: 7px;\n  background: var(--dshmdc-code-bg);\n  gap: 2px;\n}\n\n.dshmdc-seg button {\n  height: 24px;\n  margin: 0;\n  padding: 0 8px;\n  border: 0;\n  border-radius: 5px;\n  background: transparent;\n  color: var(--dshmdc-muted);\n  font-family: inherit;\n  font-size: 12px;\n  font-weight: 500;\n  line-height: 24px;\n  white-space: nowrap;\n  cursor: pointer;\n}\n\n.dshmdc-seg button:hover {\n  color: var(--dshmdc-fg);\n}\n\n.dshmdc-seg button[aria-pressed="true"] {\n  background: var(--dshmdc-bg);\n  color: var(--dshmdc-fg);\n  font-weight: 600;\n  box-shadow: 0 1px 2px rgba(0, 0, 0, .08);\n}\n\n.dshmdc-btn {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  width: 28px;\n  height: 28px;\n  margin: 0;\n  padding: 0;\n  border: 0;\n  border-radius: 6px;\n  background: transparent;\n  color: var(--dshmdc-muted);\n  cursor: pointer;\n}\n\n.dshmdc-btn:hover {\n  background: var(--dshmdc-hover);\n  color: var(--dshmdc-fg);\n}\n\n.dshmdc-btn:focus-visible,\n.dshmdc-seg button:focus-visible,\n.dshmdc-source:focus-visible {\n  outline: 2px solid var(--dshmdc-accent);\n  outline-offset: 2px;\n}\n\n.dshmdc-flash {\n  position: absolute;\n  right: 10px;\n  bottom: -24px;\n  z-index: 2;\n  padding: 2px 8px;\n  border-radius: 6px;\n  background: var(--dshmdc-head-bg);\n  border: 1px solid var(--dshmdc-border);\n  color: var(--dshmdc-accent);\n  font-size: 11.5px;\n  font-weight: 600;\n  line-height: 18px;\n  white-space: nowrap;\n  pointer-events: none;\n  opacity: 0;\n  transform: translateY(-2px);\n}\n\n.dshmdc-flash.is-on {\n  opacity: 1;\n  transform: translateY(0);\n}\n\n.dshmdc-flash[data-tone="bad"] {\n  color: var(--dshmdc-bad);\n}\n\n.dshmdc-body {\n  padding: 16px 18px;\n  background: var(--dshmdc-bg);\n}\n\n.dshmdc[data-mode="source"] .dshmdc-body {\n  padding: 0;\n}\n\n.dshmdc-source {\n  margin: 0;\n  padding: 14px 16px;\n  overflow-x: auto;\n  background: var(--dshmdc-bg);\n  color: var(--dshmdc-fg);\n  font: 13px/1.6 var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace);\n  white-space: pre-wrap;\n  overflow-wrap: anywhere;\n  word-break: normal;\n}\n\n/* 서식 적용된 마크다운 문서 본문 */\n.dshmdc-doc {\n  font-size: 14px;\n  line-height: 1.68;\n  color: var(--dshmdc-fg);\n  overflow-wrap: anywhere;\n}\n\n.dshmdc-doc > :first-child {\n  margin-top: 0;\n}\n\n.dshmdc-doc > :last-child {\n  margin-bottom: 0;\n}\n\n.dshmdc-h {\n  margin: 18px 0 8px;\n  font-weight: 700;\n  line-height: 1.38;\n  color: var(--dshmdc-fg);\n}\n\n.dshmdc-h1 {\n  font-size: 18px;\n  padding-bottom: 6px;\n  border-bottom: 1px solid var(--dshmdc-border);\n}\n\n.dshmdc-h2 {\n  font-size: 15.5px;\n}\n\n.dshmdc-h3 {\n  font-size: 14.5px;\n}\n\n.dshmdc-h4,\n.dshmdc-h5,\n.dshmdc-h6 {\n  font-size: 14px;\n}\n\n.dshmdc-p {\n  margin: 0 0 10px;\n}\n\n.dshmdc-list {\n  margin: 0 0 10px;\n  padding-left: 20px;\n}\n\n.dshmdc-list li {\n  margin: 4px 0;\n}\n\n.dshmdc-list .dshmdc-list {\n  margin: 4px 0 2px;\n}\n\n.dshmdc-task-list {\n  list-style: none;\n  padding-left: 2px;\n}\n\n.dshmdc-task-item {\n  display: flex;\n  align-items: flex-start;\n  gap: 8px;\n}\n\n.dshmdc-check {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  flex: none;\n  width: 16px;\n  height: 16px;\n  margin-top: 4px;\n  border: 1.5px solid var(--dshmdc-border);\n  border-radius: 4px;\n  font-size: 11px;\n  font-weight: 700;\n  line-height: 1;\n}\n\n.dshmdc-check[data-checked="true"] {\n  border-color: var(--dshmdc-accent);\n  background: var(--dshmdc-accent);\n  color: #ffffff;\n}\n\n.dshmdc-li-body {\n  min-width: 0;\n  flex: 1 1 auto;\n}\n\n.dshmdc-inline-code {\n  padding: 1px 5px;\n  border-radius: 4px;\n  background: var(--dshmdc-code-bg);\n  font: 0.9em/1.45 var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace);\n  word-break: break-word;\n}\n\n.dshmdc-link {\n  color: var(--dshmdc-accent);\n  text-decoration: underline;\n  text-underline-offset: 2px;\n}\n\n.dshmdc-quote {\n  margin: 0 0 10px;\n  padding: 6px 12px;\n  border-left: 3px solid var(--dshmdc-accent);\n  background: var(--dshmdc-accent-soft);\n  border-radius: 0 6px 6px 0;\n  color: var(--dshmdc-fg);\n}\n\n.dshmdc-quote > :first-child {\n  margin-top: 0;\n}\n\n.dshmdc-quote > :last-child {\n  margin-bottom: 0;\n}\n\n.dshmdc-hr {\n  margin: 14px 0;\n  border: 0;\n  border-top: 1px solid var(--dshmdc-border);\n}\n\n.dshmdc-subcode {\n  margin: 10px 0;\n  border: 1px solid var(--dshmdc-border);\n  border-radius: 8px;\n  background: var(--dshmdc-head-bg);\n  overflow: hidden;\n}\n\n.dshmdc-subcode-lang {\n  padding: 4px 10px;\n  border-bottom: 1px solid var(--dshmdc-border);\n  color: var(--dshmdc-muted);\n  font: 500 11px/16px var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace);\n}\n\n.dshmdc-subcode pre {\n  margin: 0;\n  padding: 10px 12px;\n  overflow-x: auto;\n  font: 12.5px/1.55 var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace);\n  white-space: pre;\n  word-break: normal;\n}\n\n.dshmdc-table-wrap {\n  margin: 10px 0;\n  overflow-x: auto;\n}\n\n.dshmdc-table {\n  width: 100%;\n  border-collapse: collapse;\n  font-size: 13px;\n}\n\n.dshmdc-table th,\n.dshmdc-table td {\n  padding: 7px 10px;\n  border: 1px solid var(--dshmdc-border);\n}\n\n.dshmdc-table th {\n  background: var(--dshmdc-head-bg);\n  font-weight: 600;\n}\n\n@container (max-width: 360px) {\n  .dshmdc-lang {\n    display: none;\n  }\n  .dshmdc-body {\n    padding: 12px 14px;\n  }\n}\n\n@media (pointer: coarse) {\n  .dshmdc-btn {\n    min-width: 44px;\n    height: 44px;\n  }\n  .dshmdc-seg button {\n    height: 36px;\n    padding: 0 10px;\n  }\n}\n\n@media (prefers-reduced-motion: no-preference) {\n  .dshmdc-btn,\n  .dshmdc-seg button,\n  .dshmdc-flash {\n    transition: background-color .14s ease, color .14s ease, opacity .14s ease, transform .14s ease;\n  }\n}\n';
      
      // src/plugin.jsx
      var PACKAGE_ID = "@dsh-korean/render-markdown";
      var FENCE_SLOT = "conversation.chat.markdown.fence";
      var FENCE_LAYER_ID = "@dsh-korean/render-markdown/fence";
      var MARKDOWN_FENCE_LAYER_ID = "@dsh-korean/render-markdown/markdown-fence";
      var LANGS = ["mermaid", "mmd"];
      function appendStyle(doc, pluginTag, css) {
        if (!doc?.head) return () => {
        };
        const tag = doc.createElement("style");
        tag.dataset.plugin = pluginTag;
        tag.textContent = css;
        doc.head.appendChild(tag);
        return () => tag.remove();
      }
      function registerDict(ctx, locale, ns, dict, label) {
        if (locale && typeof locale.register === "function") {
          ctx.effect(() => locale.register(ns, dict), label);
          return {
            t: typeof locale.bind === "function" ? locale.bind(ns) : void 0,
            subscribe: typeof locale.subscribe === "function" ? (fn) => locale.subscribe(fn) : void 0
          };
        }
        return {};
      }
      function createPlugin(require2) {
        const loadMermaid = () => require2.async("./client.mermaid.js");
        return {
          inject: ["slots", "locale"],
          apply(ctx) {
            if (typeof window === "undefined" || !window.document) return;
            const doc = window.document;
            const locale = ctx.locale;
            const hasLocale = !!(locale && typeof locale.register === "function");
            const optionsStore = createOptionsStore(browserStorage(window), window);
            ctx.effect(() => () => optionsStore.dispose(), "dsh-markdown: options store");
            registerDict(ctx, locale, OPTIONS_NS, dictionaries, "dsh-markdown: options dictionaries");
            const footnoteI18n = registerDict(ctx, locale, NS, dictionaries2, "dsh-markdown: footnote dictionaries");
            const pathI18n = registerDict(ctx, locale, NS2, dictionaries3, "dsh-markdown: path-links dictionaries");
            const docExportI18n = registerDict(ctx, locale, NS3, dictionaries4, "dsh-markdown: doc-export dictionaries");
            const scrollNavI18n = registerDict(ctx, locale, NS5, dictionaries6, "dsh-markdown: scroll-nav dictionaries");
            if (hasLocale) ctx.effect(() => locale.register(NS7, dictionaries8), "dsh-markdown: mermaid dictionaries");
            if (hasLocale) ctx.effect(() => locale.register(MARKDOWN_CARD_NS, dictionaries9), "dsh-markdown: markdown-card dictionaries");
            ctx.effect(() => appendStyle(doc, "dsh-markdown-options", options_style_default), "dsh-markdown: options styles");
            ctx.slots.inject("plugins.bundle.config", () => ctx.slots.register({
              name: "plugins.bundle.config",
              key: PACKAGE_ID,
              ...hasLocale ? { locale: OPTIONS_NS } : {},
              inject: () => ({ store: optionsStore })
            }, MarkdownOptionsCard));
            ctx.effect(
              () => mountToggleFeature(optionsStore, "footnote", () => install(window, footnoteI18n)),
              "dsh-markdown: footnote preview"
            );
            ctx.effect(
              () => mountToggleFeature(optionsStore, "mermaid", () => appendStyle(doc, "dsh-markdown-mermaid", style_default)),
              "dsh-markdown: mermaid styles"
            );
            const renderer = createRenderer(loadMermaid);
            const paletteStore = createPaletteStore(window);
            const MermaidLayer = createFenceLayer({ renderer, paletteStore });
            function FenceSwitch(props) {
              const enabled = (0, import_react8.useSyncExternalStore)(optionsStore.subscribe, () => optionsStore.isEnabled("mermaid"));
              if (!enabled) return props.children ?? null;
              return /* @__PURE__ */ import_react8.default.createElement(MermaidLayer, { ...props });
            }
            for (const key of LANGS) {
              ctx.slots.inject(FENCE_SLOT, () => ctx.slots.register({
                name: FENCE_SLOT,
                key,
                id: FENCE_LAYER_ID,
                ...hasLocale ? { locale: NS7 } : {}
              }, FenceSwitch));
            }
            if (typeof ctx.inject === "function") {
              ctx.inject(SERVICES, (scope) => {
                scope.effect(
                  () => mountToggleFeature(optionsStore, "pathLinks", () => install2(window, depsFrom(scope, pathI18n))),
                  "dsh-markdown: path links"
                );
              });
            }
            ctx.effect(
              () => mountToggleFeature(optionsStore, "markdownCard", () => appendStyle(doc, "dsh-markdown-card", style_default2)),
              "dsh-markdown: markdown-card styles"
            );
            const MarkdownLayer = createMarkdownFenceLayer();
            function MarkdownFenceSwitch(props) {
              const enabled = (0, import_react8.useSyncExternalStore)(optionsStore.subscribe, () => optionsStore.isEnabled("markdownCard"));
              if (!enabled) return props.children ?? null;
              return /* @__PURE__ */ import_react8.default.createElement(MarkdownLayer, { ...props });
            }
            for (const key of MARKDOWN_LANGS) {
              ctx.slots.inject(FENCE_SLOT, () => ctx.slots.register({
                name: FENCE_SLOT,
                key,
                id: MARKDOWN_FENCE_LAYER_ID,
                ...hasLocale ? { locale: MARKDOWN_CARD_NS } : {}
              }, MarkdownFenceSwitch));
            }
            ctx.effect(() => install3(window, docExportI18n), "dsh-markdown: doc export toolbar");
            const pathCopyI18n = registerDict(ctx, locale, NS4, dictionaries5, "dsh-markdown: path-copy dictionaries");
            ctx.effect(() => install4(window, pathCopyI18n), "dsh-markdown: path copy");
            const fileReader = { read: null };
            if (typeof ctx.inject === "function") {
              ctx.inject(SERVICES2, (scope) => {
                scope.effect(() => {
                  fileReader.read = (sessionId, path, signal) => scope.remote.workspaceFiles.readBytes(sessionId, path, {}, signal);
                  return () => {
                    fileReader.read = null;
                  };
                }, "dsh-markdown: file reader");
              });
            }
            const fileActionsI18n = registerDict(ctx, locale, NS6, dictionaries7, "dsh-markdown: file-actions dictionaries");
            ctx.effect(() => appendStyle(doc, "dsh-markdown-file-actions", CSS7), "dsh-markdown: file-actions styles");
            ctx.effect(
              () => appendStyle(doc, "dsh-markdown-reading-view", `${style_default2}
      ${CSS6}`),
              "dsh-markdown: reading-view styles"
            );
            const readingModes = createModeStore();
            for (const [viewer, key] of Object.entries(VIEWERS)) {
              const FileActions = createFileActions({ getRead: () => fileReader.read, win: window, viewer, modes: readingModes });
              ctx.slots.inject(ACTION_SLOT, () => ctx.slots.register({
                name: ACTION_SLOT,
                key,
                ...fileActionsI18n.t ? { locale: NS6 } : {}
              }, FileActions));
            }
            ctx.effect(
              () => mountScrollNavFeature(optionsStore, (mode) => install5(window, scrollNavI18n, mode)),
              "dsh-markdown: scroll nav"
            );
          },
          internals: {
            createOptionsStore,
            mountToggleFeature,
            mountScrollNavFeature,
            MarkdownOptionsCard,
            footnote: footnote_exports,
            pathLinks: path_links_exports,
            docExport: doc_export_exports,
            pathCopy: path_copy_exports,
            scrollNav: scroll_nav_exports,
            fileActions: file_actions_exports,
            readingView: reading_view_exports,
            mermaid: { createRenderer, createPaletteStore, createFenceLayer },
            markdownCard: { createMarkdownFenceLayer }
          }
        };
      }
    })(module, exports, require)
    return module.exports.createPlugin(require)
  },
})
