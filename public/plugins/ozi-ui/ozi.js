/**
 *
 * ------------------------------------------
 * ozi
 * ------------------------------------------
 * Ver: 2.2.0
 * 2026-11-30
 *
 * v2.2.0 — carrega core/ozi-inspect.js (opcional, logo após o ozi-attrs, que ele usa): OZI.inspect(),
 *   N8 do roadmap "pronto para IA" (pacote 2.13.0). OZI.version → 2.2.0.
 *
 * v2.1.0 — carrega core/ozi-attrs.js (opcional, logo após o ozi-hooks): aviso OZI-W001 de atributo
 *   data-ozi-* desconhecido, só em desenvolvimento (decisão #25). OZI.version → 2.1.0.
 *
 * v2.0.0 — índice de versão da geração v2 (JS puro, zero dependência de terceiros).
 *   ozi.js é o marcador de versão da biblioteca. Bump 1.0.7 → 2.0.0 no corte v2.
 *   Release formal 2.0.0 no Packagist: corte de 2026-08-02.
 *
 *
 * Ponto de entrada único do OZI-UI.
 *
 * O dev coloca apenas:
 *   <script src="./plugins/ozi-ui/ozi.js"></script>
 *
 * Com customização (opcional, sempre depois):
 *   <script src="./plugins/ozi-ui/ozi.js"></script>
 *   <script>
 *       oziConf({ lang: 'pt-BR', theme: 'bootstrap5' });
 *   </script>
 *
 * Sequência interna de boot:
 *   1. Cria window.OZI e window.oziConf (imediato)
 *   2. Detecta urlBase pelo próprio src
 *   3. Aguarda DOM pronto
 *   4. Carrega subsistemas do core (ozi-conf, ozi-theme, ozi-hooks, ozi-attrs, ozi-lang, ozi-helpers, ozi-integrations)
 *   5. Aplica oziConf() pendente se houver
 *   6. Carrega plugins declarados (default: todos)
 *   7. OZI.isReady = true → dispara callbacks OZI.ready()
 *
 * Pacote 2.9.1 (2026-11-18) — sem bump de OZI.version:
 *   - [FIX] [OZI-11] OZI.hooks nasce como stub com fila (_hooksStub), nao `{}`:
 *     plugin que registra antes do boot (wire:navigate) nao quebra nem perde o
 *     registro; o boot repassa a fila ao ligar window.OziHooks.
 *
 * Pacote 2.8.0 (2026-10-29) — sem bump de OZI.version (marcador da geração, só muda no MAJOR):
 *   - core/ozi-theme.js entra na lista de subsistemas (opcional) e em OZI.theme.
 *
 * Changelog 2.0.0 (corte, 2026-08-02):
 *   - [CORTE] _bridgeHooks REMOVIDO — era redundante. O ozi-loaddata ja dispara
 *     OZI.hooks.afterRender direto no fim de zldRenderDependencies() ([FIX-HOOKS]
 *     da v4.0.5). Como window.__zldConf E o zldConf interno do loaddata, manter
 *     os dois rodava o afterRender DUAS VEZES por render ZLD. Ver secao [9].
 *   - [CORTE] ozi-copy / ozi-paste arquivados (descontinuados na v2, uso zero
 *     medido na F0) — fora do _pluginMap; substitutos = receitas Alpine.
 *   - MANTIDOS de proposito (rampa de migracao documentada em migration.md):
 *     shims v1 em integrations/adapters/, aliases zld*, core/jquery-3.7.1.min.js.
 *     Remocao desses fica para a 3.0.0, apos janela de depreciacao.
 *
 * Changelog v1.0.0:
 *   - [FIX-D] Versao alinhada para 1.0.0 — release oficial.
 *     A versao anterior (1.0.1) estava dessincronizada com os demais arquivos do ecossistema.
 *   - [FIX] _bridgeHooks — adicionada flag de reentrada __oziRunning
 *     para evitar loop: zldConf.afterRender → OZI.hooks.run() → zldConf.afterRender.
 *     O compat:zld-hooks foi removido do ozi-hooks.js — a ponte e unidirecional.
 */

(function (window, document) {
    'use strict';

    /* ─────────────────────────────────────────────
     * [1] GUARD — idempotência
     * ───────────────────────────────────────────── */

    if (window.OZI) {
        console.warn('[OZI] já inicializado. Ignorando.');
        return;
    }

    /* ─────────────────────────────────────────────
     * [2] AUTO-DETECÇÃO DO urlBase
     * ───────────────────────────────────────────── */

    var _urlBase = (function () {
        var scripts = document.getElementsByTagName('script');
        for (var i = 0; i < scripts.length; i++) {
            var src = scripts[i].src || '';
            if (/\/(ozi\.js|ozi-core\.js)(\?|$)/.test(src)) {
                return src.replace(/\/(ozi\.js|ozi-core\.js)(\?.*)?$/, '/');
            }
        }
        return './plugins/ozi-ui/';
    })();

    /* ─────────────────────────────────────────────
     * [3] NAMESPACE GLOBAL — slots vazios
     * ───────────────────────────────────────────── */

    var OZI = {
        version: '2.2.0',

        conf:         {},
        theme:        {},
        helpers:      {},
        modules:      {},
        components:   {},
        behaviors:    {},
        lang:         {},
        hooks:        _hooksStub(),
        integrations: {},
        loader:       {},

        isReady:         false,
        _readyCallbacks: []
    };

    window.OZI = OZI;

    /* [OZI-11, pacote 2.9.1] OZI.hooks ANTES do boot. Era `{}`: um plugin que
       rodava antes do boot (wire:navigate — readyState ja 'complete', o plugin
       roda na hora e o boot so no setTimeout) via OZI.hooks "truthy" e chamava
       OZI.hooks.afterRender.register → TypeError em 6 plugins (validate,
       actions, suggest, toggle, check, integrations); os outros 8, com guarda
       completa, pulavam o registro EM SILENCIO e ficavam sem re-init naquela
       visita. O stub tem a mesma forma dos canais reais e enfileira; o boot
       repassa a fila quando liga window.OziHooks (_flush). Conserta os 14
       pontos sem tocar em nenhum. */
    function _hooksStub() {
        var queue = [];
        function channel(name) {
            return {
                _stub: true,
                register:       function (id, fn) { queue.push([name, 'register', id, fn]); },
                registerSource: function (id, fn) { queue.push([name, 'registerSource', id, fn]); },
                unregister:     function (id) {
                    queue = queue.filter(function (q) { return !(q[0] === name && q[1] === 'register' && q[2] === id); });
                },
                getRegistered:  function () {
                    return queue.filter(function (q) { return q[0] === name && q[1] === 'register'; })
                                .map(function (q) { return q[2]; });
                },
                run:            function () {}
            };
        }
        return {
            _stub:        true,
            afterRender:  channel('afterRender'),
            beforeRender: channel('beforeRender'),
            _flush: function (real) {
                var pending = queue;
                queue = [];
                pending.forEach(function (q) {
                    var ch = real && real[q[0]];
                    if (ch && typeof ch[q[1]] === 'function') ch[q[1]](q[2], q[3]);
                });
                return pending.length;
            }
        };
    }

    /* ─────────────────────────────────────────────
     * [4] oziConf() GLOBAL
     * Ponto único de configuração — tema, lang, plugins.
     * Chamadas antes do boot são enfileiradas e aplicadas
     * após OziConf.init() na sequência de boot.
     * ───────────────────────────────────────────── */

    var _pendingConf = null;

    window.oziConf = function (userConfig) {
        if (!userConfig || typeof userConfig !== 'object') return;

        if (!OZI.isReady) {
            _pendingConf = _pendingConf || {};
            _deepMerge(_pendingConf, userConfig);
            return;
        }

        if (window.OziConf && typeof window.OziConf.apply === 'function') {
            window.OziConf.apply(userConfig);
            OZI.conf = window.OziConf.get();
        }
    };

    /* ─────────────────────────────────────────────
     * [5] READY — callbacks pós-boot
     * ───────────────────────────────────────────── */

    OZI.ready = function (callback) {
        if (typeof callback !== 'function') return this;
        if (this.isReady) { callback(this); }
        else              { this._readyCallbacks.push(callback); }
        return this;
    };

    /* ─────────────────────────────────────────────
     * [6] MERGE PROFUNDO
     * ───────────────────────────────────────────── */

    function _deepMerge(target, source) {
        if (!source || typeof source !== 'object') return target;
        Object.keys(source).forEach(function (key) {
            var s = source[key], t = target[key];
            if (s && typeof s === 'object' && !Array.isArray(s) &&
                t && typeof t === 'object' && !Array.isArray(t)) {
                _deepMerge(t, s);
            } else {
                target[key] = s;
            }
        });
        return target;
    }

    /* ─────────────────────────────────────────────
     * [7] LOG INTERNO
     * ───────────────────────────────────────────── */

    function _log(level, msg) {
        var active = OZI.conf && OZI.conf.core && OZI.conf.core.log;
        if (!active && level === 'info') return;
        var args = ['[OZI v' + OZI.version + ']'].concat(
            Array.prototype.slice.call(arguments, 1)
        );
        if (level === 'warn')  console.warn.apply(console, args);
        if (level === 'error') console.error.apply(console, args);
        if (level === 'info')  console.log.apply(console, args);
    }

    OZI._log = _log;

    /* ─────────────────────────────────────────────
     * [8] CARREGAMENTO INLINE DOS SUBSISTEMAS DO CORE
     * ───────────────────────────────────────────── */

    function _loadScript(url, optional) {
        return new Promise(function (resolve, reject) {
            if (document.querySelector('script[src="' + url + '"]')) {
                resolve(); return;
            }
            var s    = document.createElement('script');
            s.type   = 'text/javascript';
            s.src    = url;
            s.async  = false;
            s.onload  = function () { resolve(); };
            s.onerror = function () {
                if (optional) { resolve(); }
                else { reject(new Error('[OZI] falha ao carregar subsistema: ' + url)); }
            };
            document.head.appendChild(s);
        });
    }

    function _loadCoreSystems() {
        var base = _urlBase.replace(/\/$/, '') + '/';

        var systems = [
            { url: base + 'core/ozi-conf.js',             optional: false },
            { url: base + 'core/ozi-theme.js',             optional: true  },
            { url: base + 'core/ozi-hooks.js',             optional: true  },
            { url: base + 'core/ozi-attrs.js',             optional: true  },
            { url: base + 'core/ozi-inspect.js',           optional: true  },
            { url: base + 'core/ozi-lang.js',              optional: true  },
            { url: base + 'core/helpers/ozi-helpers.js',   optional: true  },
            { url: base + 'core/ozi-loader.js',            optional: false },
            { url: base + 'core/ozi-integrations.js',      optional: true  }
        ];

        return systems.reduce(function (chain, item) {
            return chain.then(function () {
                return _loadScript(item.url, item.optional);
            });
        }, Promise.resolve());
    }

    /* ─────────────────────────────────────────────
     * [9] PONTE DE HOOKS — REMOVIDA no corte 2.0.0
     *
     * A ponte zldConf.zldHooks -> OZI.hooks que vivia aqui (_bridgeHooks)
     * ficou REDUNDANTE: o proprio ozi-loaddata dispara OZI.hooks.afterRender
     * direto, no fim de zldRenderDependencies() (ozi-loaddata.js, [FIX-HOOKS]
     * da v4.0.5) — justamente porque a ponte NAO existe no caminho @oziScripts.
     *
     * Como window.__zldConf E o zldConf interno do loaddata (ozi-loaddata.js:961),
     * manter as duas rodava OZI.hooks.afterRender DUAS VEZES por render ZLD.
     * A remocao elimina a dupla execucao; o re-init continua garantido pelo
     * loaddata em qualquer caminho de boot (ozi.js ou @oziScripts).
     * ───────────────────────────────────────────── */

    /* ─────────────────────────────────────────────
     * [10] COMPAT RETROATIVA — aliases v0.x
     * ───────────────────────────────────────────── */

    function _installAliases() {

        if (!Object.getOwnPropertyDescriptor(window, 'oziCore')) {
            Object.defineProperty(window, 'oziCore', {
                get: function () {
                    _log('warn', 'window.oziCore depreciado → use window.OZI');
                    return OZI;
                },
                configurable: true
            });
        }

        if (!Object.getOwnPropertyDescriptor(window, 'zldConf')) {
            Object.defineProperty(window, 'zldConf', {
                get: function () {
                    _log('warn', 'window.zldConf depreciado → use oziConf({ pluginConf: { loaddata: {} } })');
                    return window.__zldConf ||
                        (OZI.conf && OZI.conf.pluginConf && OZI.conf.pluginConf.loaddata) ||
                        {};
                },
                configurable: true
            });
        }

        if (!Object.getOwnPropertyDescriptor(window, 'oziLoaddata')) {
            Object.defineProperty(window, 'oziLoaddata', {
                get: function () {
                    _log('warn', 'window.oziLoaddata depreciado → use window.oziLoadData');
                    return window.oziLoadData || null;
                },
                configurable: true
            });
        }

        if (!Object.getOwnPropertyDescriptor(window, 'OziFrameworks')) {
            Object.defineProperty(window, 'OziFrameworks', {
                get: function () {
                    _log('warn', 'window.OziFrameworks depreciado → use OZI.integrations');
                    return OZI.integrations || null;
                },
                configurable: true
            });
        }
    }

    /* ─────────────────────────────────────────────
     * [11] BOOTSTRAP PRINCIPAL
     * ───────────────────────────────────────────── */

    function _bootstrap() {
        _log('info', 'iniciando boot...');

        _loadCoreSystems()
            .then(function () {

                if (typeof window.OziConf === 'undefined') {
                    throw new Error('ozi-conf.js não carregou corretamente.');
                }

                var _userSetUrlBase = _pendingConf && _pendingConf.core && _pendingConf.core.urlBase;

                var conf = window.OziConf.init();

                if (_pendingConf) {
                    window.OziConf.apply(_pendingConf);
                    conf = window.OziConf.get();
                    _pendingConf = null;
                }

                if (!_userSetUrlBase) {
                    if (!conf.core) conf.core = {};
                    conf.core.urlBase = _urlBase;
                }

                OZI.conf = conf;

                if (typeof window.OziTheme !== 'undefined') {
                    OZI.theme = window.OziTheme;
                    _log('info', 'theme: ok — modo', OZI.theme.mode());
                }

                if (typeof window.OziHooks !== 'undefined') {
                    var _stub = OZI.hooks;
                    OZI.hooks = window.OziHooks;
                    if (typeof OZI.hooks._boot === 'function') OZI.hooks._boot();
                    /* registros feitos antes do boot (ver _hooksStub) */
                    var _queued = (_stub && _stub._stub && typeof _stub._flush === 'function') ? _stub._flush(OZI.hooks) : 0;
                    _log('info', 'hooks: ok' + (_queued ? ' — ' + _queued + ' registro(s) da fila pré-boot' : ''));
                } else {
                    _log('warn', 'ozi-hooks.js não carregado.');
                }

                if (typeof window.OziLang !== 'undefined') {
                    OZI.lang = window.OziLang;
                    if (typeof OZI.lang.init === 'function') {
                        OZI.lang.init(conf.lang || 'en', conf.fallbackLang || 'en');
                    }
                    _log('info', 'lang: ok —', OZI.lang.current || conf.lang);
                } else {
                    _log('warn', 'ozi-lang.js não carregado.');
                }

                if (typeof window.OziHelpers !== 'undefined') {
                    OZI.helpers = window.OziHelpers;
                    _log('info', 'helpers: ok');
                }

                if (typeof window.OziIntegrations !== 'undefined') {
                    OZI.integrations = window.OziIntegrations;
                    if (typeof OZI.integrations._boot === 'function') {
                        OZI.integrations._boot(conf.integrations || []);
                    }
                    _log('info', 'integrations: ok');
                }

                if (typeof window.OziLoader !== 'undefined') {
                    OZI.loader = window.OziLoader;
                    _log('info', 'loader: ok');
                } else {
                    throw new Error('ozi-loader.js não carregou corretamente.');
                }

                _installAliases();

                var loadList = window.OziConf.getLoadList();
                _log('info', 'plugins a carregar:', loadList.map(function (p) { return p.name; }).join(', '));

                return OZI.loader.loadPlugins(loadList, conf.core && conf.core.log, _urlBase);
            })
            .then(function () {

                // isReady sobe apenas aqui — depois de todos os plugins prontos
                OZI.isReady = true;

                OZI._readyCallbacks.forEach(function (fn) {
                    try { fn(OZI); } catch (e) { _log('warn', 'erro em OZI.ready() callback:', e); }
                });
                OZI._readyCallbacks = [];

                _log('info', 'OZI v' + OZI.version + ' pronto ✓');
            })
            .catch(function (err) {
                console.error('[OZI] boot falhou:', err.message);
                if (OZI.conf && OZI.conf.core && OZI.conf.core.failFast) throw err;
            });
    }

    /* ─────────────────────────────────────────────
     * [12] AUTO-BOOT
     * ───────────────────────────────────────────── */

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', _bootstrap);
    } else {
        setTimeout(_bootstrap, 0);
    }

})(window, document);