/**
 * ------------------------------------------
 * ozi-toggle
 * ------------------------------------------
 * Ver: 3.1.0
 * 2026-11-30
 *
 *
 *
 * Responsabilidade:
 *   - Show/hide declarativo de conteúdo via trigger
 *   - Indicadores visuais de estado no trigger (show/hide elements)
 *   - Animação de ícone coordenada com fade na troca de estado
 *   - Slide animado opcional via data-ozi-toggle-options no content
 *   - ARIA: aria-expanded, aria-hidden, aria-controls
 *   - Eventos: ozi:toggle-open, ozi:toggle-close, ozi:toggle-change
 *
 * Atributos [1] Estrutura:
 *   data-ozi-toggle-trigger="id"   <- gatilho do toggle
 *   data-ozi-toggle-content="id"   <- conteudo a alternar
 *
 * Atributos [2] Indicadores visuais no trigger:
 *   data-ozi-toggle-show           <- visivel quando content esta OCULTO
 *   data-ozi-toggle-hide           <- visivel quando content esta VISIVEL
 *   data-ozi-toggle-icon           <- anima com fade na troca de estado
 *
 * Atributos [3] Animação — colocado no CONTENT:
 *   data-ozi-toggle-options="slide-time:600;"  <- ativa slide animado
 *
 * Dependencias: ozi.js (OZI.hooks, OZI.helpers) — zero jQuery (contrato de camadas v2).
 * Expoe: OZI.behaviors.toggle, window.OziToggle (compat)
 *        window.oziToggleToggle/Open/Close/Sync (compat v0.x)
 *
 * Changelog:
 *   - v3.1.0: `inspect(el)` (gancho do OZI.inspect, N8, 2.13.0): papel (trigger/content), nome, nº
 *       de triggers e conteúdos, aberto, aria-expanded; `no-content` no trigger sem conteúdo. Só
 *       leitura.
 *   - v3.0.1: achados do manifesto (2.11.6):
 *       - [FIX] Conteudo escondido por CSS (classe com display:none, atributo
 *         hidden) agora abre: depois de limpar o display inline, se o CSS ainda
 *         esconde, usa display:block (o show() do jQuery da v1 fazia isso; a 3.0.0
 *         so limpava o inline e o conteudo nunca aparecia). Classe com !important
 *         (.d-none do Bootstrap) continua vencendo.
 *       - [FIX] Sincronizacao inicial no boot: o hook afterRender era registrado
 *         depois da 1a rodada (fonte 'dom' do ozi-hooks), e com o ozi.js o trigger
 *         ficava com os dois rotulos (show e hide) visiveis ate o 1o clique.
 *       - [FIX] Estado lido do CONTEUDO (display proprio), nao dos rotulos do
 *         trigger: conteudo aberto de inicio ficava com aria-expanded="false" e o
 *         rotulo "mostrar". toggle() passa o estado final aos indicadores.
 *       - [FIX] aria-controls = ids reais dos conteudos (sem id, o atributo nao e
 *         posto). Antes recebia o nome do grupo, que nao e id de nada.
 *       - [FIX] source: 'api' em open/close/toggle chamados pela API (e aliases
 *         oziToggle*); 'user' so no clique. Antes sempre 'user'.
 *   - v3.0.0: [V2-F2] Migracao para JS puro (docs/ozi-ui-v2-contratos.md, dev-hard):
 *       - Coleta/estado via querySelectorAll, closest, classList, style.display —
 *         zero jQuery no motor.
 *       - Slide (slideDown/slideUp) e fade de icone reimplementados com a Web
 *         Animations API (Element.animate) — mede scrollHeight/opacity atual e
 *         anima entre valores explicitos; substitui $.animate/slideDown/slideUp.
 *       - ':visible' do jQuery substituido por isVisible() (offsetWidth/Height/
 *         getClientRects — mesma heuristica usada internamente pelo jQuery).
 *       - Fim do dual-dispatch: _emit() usa somente OZI.helpers.emit() (CustomEvent
 *         nativo com bubbles+detail no contrato v2). Nomes ozi:toggle-* preservados;
 *         nenhum shim necessario (inventario F0: ozi:toggle-* nao e consumido no
 *         Central RH).
 *       - Delegacao de clique nativa em document (closest() no lugar de $.on
 *         delegado).
 *       - API publica inalterada: OZI.behaviors.toggle.{open,close,toggle,sync,
 *         syncAll} + aliases globais de compat v0.x.
 *   - v2.0.1: Corrigido: resolveOptions restaurado da v1.2.0 — le do $content com flag hasOptions
 *     (v1.0.0 lia do trigger primeiro, perdendo o atributo no content)
 *   - Corrigido: $content.stop(true,true) restaurado antes de slideDown/slideUp
 *   - Corrigido: runBatch restaurado para coordenar multiplos contents
 *   - Corrigido: animacao de icone coordenada restaurada da v1.2.0
 *     (fade-out icone atual -> troca estado -> fade-in icone novo)
 *   - Mantido: aria-controls, aria-expanded, aria-hidden da v1.0.0
 *   - Mantido: eventos ozi:toggle-open, ozi:toggle-close, ozi:toggle-change
 *   - Mantido: hook OZI.hooks.afterRender com root scoped
 *   - Mantido: aliases oziToggleToggle/Open/Close/Sync
 */

(function (window, document) {
    'use strict';

    // ---------------------------------------------
    // [1] GUARD - Singleton
    // ---------------------------------------------

    if (window.OziToggle) return;


    // ---------------------------------------------
    // [2] SELETORES E ATTRS
    // ---------------------------------------------

    var SELECTORS = {
        trigger: '[data-ozi-toggle-trigger]',
        content: '[data-ozi-toggle-content]',
        show:    '[data-ozi-toggle-show]',
        hide:    '[data-ozi-toggle-hide]',
        icon:    '[data-ozi-toggle-icon]'
    };

    var ATTRS = {
        trigger: 'data-ozi-toggle-trigger',
        content: 'data-ozi-toggle-content',
        options: 'data-ozi-toggle-options'
    };

    var DEFAULTS = {
        slideTime:    600,
        iconFadeTime: 280
    };


    // ---------------------------------------------
    // [3] UTILITARIO
    // ---------------------------------------------

    function str(value) {
        return String(value == null ? '' : value).trim();
    }

    // heuristica equivalente ao jQuery :visible — sem depender de layout forçado extra
    function isVisible(el) {
        return !!(el.offsetWidth || el.offsetHeight || (el.getClientRects && el.getClientRects().length));
    }

    // [3.0.1] estado do CONTEUDO pelo display dele mesmo, nao pelo layout: um
    // conteudo aberto dentro de um pai oculto (aba, painel) continua "aberto"
    function isOpen(el) {
        return !!el && window.getComputedStyle(el).display !== 'none';
    }

    // [3.0.1] mostra limpando o display inline; se o CSS ainda esconde (classe com
    // display:none, atributo hidden), usa block, como o show() do jQuery da v1
    function reveal(el) {
        el.style.display = '';
        if (window.getComputedStyle(el).display === 'none') el.style.display = 'block';
    }


    // ---------------------------------------------
    // [4] COLETA DE ELEMENTOS
    // ---------------------------------------------

    function getTriggersById(id) {
        id = str(id);
        return Array.prototype.filter.call(
            document.querySelectorAll(SELECTORS.trigger),
            function (el) { return str(el.getAttribute(ATTRS.trigger)) === id; }
        );
    }

    function getContentsById(id) {
        id = str(id);
        return Array.prototype.filter.call(
            document.querySelectorAll(SELECTORS.content),
            function (el) { return str(el.getAttribute(ATTRS.content)) === id; }
        );
    }


    // ---------------------------------------------
    // [5] PARSE DE OPCOES
    // Le do content com flag hasOptions.
    // ---------------------------------------------

    function parseOptions(rawOptions) {
        var options = {};
        if (!rawOptions) return options;

        String(rawOptions).split(';').forEach(function (part) {
            var item = str(part);
            if (!item) return;

            var sep = item.indexOf(':');
            if (sep === -1) return;

            var key = str(item.slice(0, sep)).toLowerCase();
            var val = str(item.slice(sep + 1));
            if (key) options[key] = val;
        });

        return options;
    }

    function resolveOptions(content) {
        var rawOptions = str(content.getAttribute(ATTRS.options));

        if (!rawOptions) {
            return { hasOptions: false, slideTime: DEFAULTS.slideTime };
        }

        var parsed    = parseOptions(rawOptions);
        var slideTime = parseInt(parsed['slide-time'], 10);

        if (isNaN(slideTime)) slideTime = DEFAULTS.slideTime;

        return { hasOptions: true, slideTime: slideTime };
    }


    // ---------------------------------------------
    // [6] RUNBATCH
    // Coordena callbacks em colecoes de Elements.
    // ---------------------------------------------

    function runBatch(items, callbackItem, callbackEnd) {
        var total     = items.length;
        var doneCount = 0;

        if (!total) {
            if (typeof callbackEnd === 'function') callbackEnd();
            return;
        }

        Array.prototype.forEach.call(items, function (item) {
            callbackItem(item, function () {
                doneCount++;
                if (doneCount >= total && typeof callbackEnd === 'function') {
                    callbackEnd();
                }
            });
        });
    }


    // ---------------------------------------------
    // [7] ARIA
    // ---------------------------------------------

    function syncContentAria(id) {
        getContentsById(id).forEach(function (el) {
            el.setAttribute('aria-hidden', isOpen(el) ? 'false' : 'true');
        });
    }


    // ---------------------------------------------
    // [8] INDICADORES VISUAIS DO TRIGGER
    // ---------------------------------------------

    function getTriggerIndicatorState(trigger) {
        var showEl = trigger.querySelector(SELECTORS.show);
        var hideEl = trigger.querySelector(SELECTORS.hide);

        var showVisible = showEl ? isVisible(showEl) : false;
        var hideVisible = hideEl ? isVisible(hideEl) : false;

        if (showVisible && !hideVisible) return 'show';
        if (hideVisible && !showVisible) return 'hide';
        if (showEl && !hideEl) return 'show';
        if (hideEl && !showEl) return 'hide';
        return 'show';
    }

    function applyTriggerIndicatorState(trigger, id, state) {
        var showEls = trigger.querySelectorAll(SELECTORS.show);
        var hideEls = trigger.querySelectorAll(SELECTORS.hide);

        Array.prototype.forEach.call(showEls, function (el) { el.style.display = (state === 'show') ? '' : 'none'; });
        Array.prototype.forEach.call(hideEls, function (el) { el.style.display = (state === 'hide') ? '' : 'none'; });

        // aria-expanded e aria-controls (adicionado v1.0.0)
        trigger.setAttribute('aria-expanded', state === 'hide' ? 'true' : 'false');
        // [3.0.1] aria-controls aponta para ids de elementos: os dos conteudos que
        // tem id. O nome do grupo nao e id de nada; sem id, o atributo sai.
        var ids = getContentsById(id).map(function (el) { return el.id; }).filter(Boolean);
        if (ids.length) trigger.setAttribute('aria-controls', ids.join(' '));
        else trigger.removeAttribute('aria-controls');
    }

    function updateIndicators(id, state) {
        var triggers = getTriggersById(id);

        if (!triggers.length) {
            syncContentAria(id);
            return;
        }

        if (state !== 'show' && state !== 'hide') {
            state = getTriggerIndicatorState(triggers[0]);
        }

        triggers.forEach(function (trigger) {
            applyTriggerIndicatorState(trigger, id, state);
        });

        syncContentAria(id);
    }


    // ---------------------------------------------
    // [9] ANIMACAO — Web Animations API
    // Mede o valor atual (scrollHeight/opacity) e anima
    // entre valores explicitos; substitui $.animate/slideDown/slideUp.
    // ---------------------------------------------

    var _slideAnimations = new WeakMap();
    var _fadeAnimations   = new WeakMap();

    function _runAnimation(registry, el, keyframes, duration, onFinish) {
        var prev = registry.get(el);
        if (prev) { try { prev.cancel(); } catch (e) {} }

        if (typeof el.animate !== 'function') {
            onFinish();
            return;
        }

        var anim = el.animate(keyframes, { duration: duration, easing: 'ease', fill: 'none' });
        registry.set(el, anim);
        anim.onfinish = function () {
            registry.delete(el);
            onFinish();
        };
    }

    function _slideDown(el, duration, done) {
        reveal(el);
        el.style.overflow = 'hidden';
        var target = el.scrollHeight;

        _runAnimation(_slideAnimations, el, [{ height: '0px' }, { height: target + 'px' }], duration, function () {
            el.style.overflow = '';
            el.style.height   = '';
            if (typeof done === 'function') done();
        });
    }

    function _slideUp(el, duration, done) {
        el.style.overflow = 'hidden';
        var start = el.scrollHeight;

        _runAnimation(_slideAnimations, el, [{ height: start + 'px' }, { height: '0px' }], duration, function () {
            el.style.display = 'none';
            el.style.overflow = '';
            el.style.height   = '';
            if (typeof done === 'function') done();
        });
    }

    function _fade(el, fromOpacity, toOpacity, duration, done) {
        if (typeof fromOpacity === 'number') el.style.opacity = String(fromOpacity);
        var from = (typeof fromOpacity === 'number')
            ? fromOpacity
            : parseFloat(window.getComputedStyle(el).opacity || '1');

        _runAnimation(_fadeAnimations, el, [{ opacity: from }, { opacity: toOpacity }], duration, function () {
            el.style.opacity = (toOpacity === 1) ? '' : String(toOpacity);
            if (typeof done === 'function') done();
        });
    }


    // ---------------------------------------------
    // [10] ANIMACAO DE ICONE
    // fade-out icone atual -> troca estado -> fade-in icone novo
    // ---------------------------------------------

    function getTriggerStateElement(trigger, state) {
        return state === 'hide'
            ? trigger.querySelector(SELECTORS.hide)
            : trigger.querySelector(SELECTORS.show);
    }

    function animateOpacityBatch(elements, fromOpacity, toOpacity, done) {
        var els = elements ? Array.prototype.slice.call(elements) : [];

        if (!els.length) {
            if (typeof done === 'function') done();
            return;
        }

        runBatch(
            els,
            function (el, next) {
                _fade(el, fromOpacity, toOpacity, DEFAULTS.iconFadeTime, next);
            },
            done
        );
    }

    function animateTriggerIndicatorState(trigger, id, state, done) {
        var currentState = getTriggerIndicatorState(trigger);

        if (state !== 'show' && state !== 'hide') {
            state = currentState === 'show' ? 'hide' : 'show';
        }

        // ja esta no estado correto
        if (currentState === state) {
            applyTriggerIndicatorState(trigger, id, state);
            if (typeof done === 'function') done();
            return;
        }

        var currentEl    = getTriggerStateElement(trigger, currentState);
        var nextEl       = getTriggerStateElement(trigger, state);
        var currentIcons = currentEl ? currentEl.querySelectorAll(SELECTORS.icon) : [];
        var nextIcons    = nextEl    ? nextEl.querySelectorAll(SELECTORS.icon)    : [];

        // sem icones — aplica direto
        if (!currentIcons.length && !nextIcons.length) {
            applyTriggerIndicatorState(trigger, id, state);
            if (typeof done === 'function') done();
            return;
        }

        // fade-out icone atual -> troca -> fade-in icone novo
        animateOpacityBatch(currentIcons, null, 0, function () {
            applyTriggerIndicatorState(trigger, id, state);
            animateOpacityBatch(nextIcons, 0, 1, function () {
                if (typeof done === 'function') done();
            });
        });
    }

    function animateIndicators(id, state) {
        var triggers = getTriggersById(id);

        if (!triggers.length) {
            syncContentAria(id);
            return;
        }

        if (state !== 'show' && state !== 'hide') {
            state = getTriggerIndicatorState(triggers[0]) === 'show' ? 'hide' : 'show';
        }

        runBatch(
            triggers,
            function (trigger, next) {
                animateTriggerIndicatorState(trigger, id, state, next);
            },
            function () {
                syncContentAria(id);
            }
        );
    }


    // ---------------------------------------------
    // [11] SHOW / HIDE DO CONTENT
    // ---------------------------------------------

    function applyShow(content, done) {
        var opts = resolveOptions(content);

        if (opts.hasOptions) {
            _slideDown(content, opts.slideTime, done);
            return;
        }

        reveal(content);
        if (typeof done === 'function') done();
    }

    function applyHide(content, done) {
        var opts = resolveOptions(content);

        if (opts.hasOptions) {
            _slideUp(content, opts.slideTime, done);
            return;
        }

        content.style.display = 'none';
        if (typeof done === 'function') done();
    }

    function invertContentState(content, done) {
        if (isOpen(content)) {
            applyHide(content, done);
        } else {
            applyShow(content, done);
        }
    }


    // ---------------------------------------------
    // [12] OPEN / CLOSE / TOGGLE
    // ---------------------------------------------

    // source: 'user' (clique) | 'api' (chamada pela API publica) — contrato v2
    function open(id, source) {
        id = str(id);
        if (!id) return;

        var contents = getContentsById(id);
        if (!contents.length) return;

        runBatch(
            contents,
            function (content, next) {
                if (isOpen(content)) { next(); return; }
                applyShow(content, next);
            },
            function () {
                animateIndicators(id, 'hide');
                _emit(id, 'ozi:toggle-open', { open: true }, source);
                _emit(id, 'ozi:toggle-change', { open: true }, source);
            }
        );
    }

    function close(id, source) {
        id = str(id);
        if (!id) return;

        var contents = getContentsById(id);
        if (!contents.length) return;

        runBatch(
            contents,
            function (content, next) {
                if (!isOpen(content)) { next(); return; }
                applyHide(content, next);
            },
            function () {
                animateIndicators(id, 'show');
                _emit(id, 'ozi:toggle-close', { open: false }, source);
                _emit(id, 'ozi:toggle-change', { open: false }, source);
            }
        );
    }

    function toggle(id, source) {
        id = str(id);
        if (!id) return;

        var contents = getContentsById(id);
        if (!contents.length) return;

        runBatch(
            contents,
            function (content, next) {
                invertContentState(content, next);
            },
            function () {
                // estado final lido do conteudo apos animacao; os indicadores
                // seguem esse estado (antes invertiam os rotulos do trigger)
                var opened = isOpen(getContentsById(id)[0]);
                animateIndicators(id, opened ? 'hide' : 'show');
                _emit(id, opened ? 'ozi:toggle-open' : 'ozi:toggle-close', { open: opened }, source);
                _emit(id, 'ozi:toggle-change', { open: opened }, source);
            }
        );
    }


    // ---------------------------------------------
    // [13] SYNC
    // ---------------------------------------------

    function syncGroup(id) {
        id = str(id);
        if (!id) return;
        if (!getContentsById(id).length) return;

        var triggers = getTriggersById(id);

        // [3.0.1] o estado vem do conteudo (antes: dos rotulos do trigger, e um
        // conteudo aberto de inicio ficava com aria-expanded="false")
        if (triggers.length) {
            updateIndicators(id, isOpen(getContentsById(id)[0]) ? 'hide' : 'show');
            return;
        }

        syncContentAria(id);
    }

    function syncAllGroups(root) {
        var scope     = root || document;
        var processed = {};

        var all = scope.querySelectorAll(SELECTORS.trigger + ', ' + SELECTORS.content);
        Array.prototype.forEach.call(all, function (el) {
            var id = str(el.getAttribute(ATTRS.trigger) || el.getAttribute(ATTRS.content));
            if (!id || processed[id]) return;
            processed[id] = true;
            syncGroup(id);
        });
    }


    // ---------------------------------------------
    // [14] EMIT — contrato v2, sem dual-dispatch
    // Nomes ozi:toggle-* preservados; inventario F0 confirma
    // que nenhum consumidor escuta ozi:toggle-* — sem shim.
    // ---------------------------------------------

    function _emit(id, eventName, extra, source) {
        extra = extra || {};

        var triggers = getTriggersById(id);
        var contents = getContentsById(id);
        var origin   = triggers[0] || contents[0] || document;

        var detail = {
            component: 'ozi-toggle',
            name:      id,
            value:     ('open' in extra) ? extra.open : null,
            source:    source === 'user' ? 'user' : 'api',
            id:        id
        };
        if ('open' in extra) detail.open = extra.open;

        var helpers = window.OZI && window.OZI.helpers;
        if (helpers && typeof helpers.emit === 'function') {
            helpers.emit(origin, eventName, detail);
        } else if (typeof CustomEvent === 'function') {
            origin.dispatchEvent(new CustomEvent(eventName, { bubbles: true, detail: detail }));
        }
    }


    // ---------------------------------------------
    // [15] BIND - delegacao nativa no document
    // ---------------------------------------------

    document.addEventListener('click', function (e) {
        var trigger = e.target.closest(SELECTORS.trigger);
        if (!trigger) return;
        var id = str(trigger.getAttribute(ATTRS.trigger));
        if (!id) return;
        e.preventDefault();
        toggle(id, 'user');
    });


    // ---------------------------------------------
    // [16] API PUBLICA - OZI.behaviors.toggle
    // ---------------------------------------------

    // a API publica emite source 'api' (o 2o argumento interno nao e exposto)
    function apiOpen(id)   { open(id, 'api'); }
    function apiClose(id)  { close(id, 'api'); }
    function apiToggle(id) { toggle(id, 'api'); }

    var toggleBehavior = {
        open:    apiOpen,
        close:   apiClose,
        toggle:  apiToggle,
        sync:    syncGroup,
        syncAll: syncAllGroups,
        /* [3.1.0, N8] gancho do OZI.inspect (core/ozi-inspect.js): só leitura. A delegação do
           clique é ligada no carregamento, então carregado = montado. */
        inspect: function (el) {
            var role = el.hasAttribute(ATTRS.trigger) ? 'trigger' : (el.hasAttribute(ATTRS.content) ? 'content' : null);
            if (!role) return { mounted: false };
            var id       = str(el.getAttribute(ATTRS[role]));
            var contents = getContentsById(id);
            var triggers = getTriggersById(id);
            var out = { mounted: true, state: {
                role: role, name: id, triggers: triggers.length, contents: contents.length,
                open: contents.length ? contents.every(isOpen) : null,
                ariaExpanded: role === 'trigger' ? el.getAttribute('aria-expanded') : null
            } };
            if (role === 'trigger' && !contents.length) {
                out.problems = [{ code: 'no-content', message: ATTRS.content + '="' + id + '" → 0' }];
            }
            return out;
        }
    };


    // alias objeto v0.x — exposto imediatamente (sem depender do OZI)
    window.OziToggle = toggleBehavior;

    // aliases funcoes soltas v0.x
    window.oziToggleToggle = apiToggle;
    window.oziToggleOpen   = apiOpen;
    window.oziToggleClose  = apiClose;
    window.oziToggleSync   = function (id) {
        if (typeof id === 'undefined' || id === null || str(id) === '') {
            syncAllGroups();
        } else {
            syncGroup(id);
        }
    };


    // ---------------------------------------------
    // [17] AUTO-INIT E HOOKS
    // ---------------------------------------------

    // registro de namespace e hook — feito direto (core zero-jQuery ja garante
    // DOM parseado ao carregar este script depois de ozi.js).
    // [3.0.1] syncAllGroups e chamado aqui tambem: a fonte 'dom' do ozi-hooks roda
    // antes de este script registrar o hook (nao ha replay para registro tardio).
    function _expose() {
        if (window.OZI && window.OZI.behaviors) {
            window.OZI.behaviors.toggle = toggleBehavior;
        }

        // hook registrado apos o boot — garante que ozi.js ja bootou
        if (window.OZI && window.OZI.hooks) {
            window.OZI.hooks.afterRender.register('behavior:toggle', function (root) {
                syncAllGroups(root);
            });
        }

        // [3.0.1] sincroniza ja: o registro acima chega depois da 1a rodada do
        // afterRender (fonte 'dom'), e sem isto o trigger ficava com os dois
        // rotulos visiveis ate o 1o clique. Repetir o sync e inofensivo.
        syncAllGroups(document);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', _expose);
    } else {
        _expose();
    }

})(window, document);
