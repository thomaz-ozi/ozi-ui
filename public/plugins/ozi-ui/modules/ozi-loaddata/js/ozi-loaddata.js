/**
 * ------------------------------------------
 * ozi-loaddata
 * ------------------------------------------
 * Ver: 5.1.0
 * 2026-11-30
 *
 * Responsabilidade:
 *   - Orquestra fetch, UI, progress bar, busy state, actions
 *   - Coleta e valida campos via OziCollector (ozi-loaddata-collector.js)
 *   - Renderiza HTML ou processa JSON no destino
 *   - Bind automatico de [data-zld-url] (click + change nativo)
 *   - Validacao interativa campo a campo
 *
 * O que NAO faz:
 *   - Nao valida diretamente — delega para OziCollector -> OZI.modules.validate
 *   - Nao conhece adapters de componentes OZI
 *
 * Dependencias:
 *   - ozi-loaddata-collector.js (auto-carregado antes do boot)
 *   - ozi-validate.js (OZI.modules.validate — carregado pelo ozi-conf antes deste)
 *   - zero jQuery (contrato de camadas v2)
 *
 * Expoe: window.oziLoadData, window.__zldConf
 *
 * Changelog:
 *   - v5.1.0: `oziLoadData.inspect(el)` (gancho do OZI.inspect, N8, 2.13.0): ocupado,
 *       aria-disabled, coletor pronto. O loaddata se expõe só no window; o inspect procura aqui.
 *   - v5.0.3: 3 correcoes achadas pelo manifesto (ozi-loaddata.manifest.json, pacote 2.11.4):
 *       - [I18N] os alertas de erro eram fixos em portugues ("Erro ao carregar.", "Nao foi
 *         possivel carregar."...) e as chaves de lang/ (loadData.sending/error/success) nunca
 *         eram lidas. Agora saem do dicionario (OZI.lang) com fallback pt-BR (regra R11).
 *         Saem `loadData.sending` e `loadData.success`: nenhuma tela as mostrava.
 *       - [FIX] data-zld-destiny-append e data-zld-destiny-before (na doc desde a v0) nao eram
 *         lidos do HTML, so da chamada por JS: no HTML a resposta sempre substituia o destino e
 *         um envio novo cancelava o anterior ("carregar mais" perdia dados).
 *       - [FIX] data-zld-log com valor fora de JSON (`yes`, `on`) lancava SyntaxError no
 *         JSON.parse e o clique nao enviava nada. Agora usa zldParseBool, como o resto.
 *   - v5.0.2: [SEGURANCA] auditoria de 2026-11-19 (aceite-loaddata-ataques.html):
 *       - token CSRF (header X-CSRF-TOKEN e _token no corpo) so para a MESMA ORIGEM;
 *         antes ia para qualquer zldUrl, inclusive de outro dominio ou `//host`.
 *       - alerta de erro escapa titulo/meta: o json.message do servidor (que repete o
 *         que o usuario digitou) executava como HTML.
 *       - pagina de erro no iframe #logErrorLaravelOzi: `sandbox` + srcdoc em vez de
 *         innerHTML no body de um iframe de mesma origem (onde <img onerror> rodava).
 *       Sem mudanca: o HTML de SUCESSO continua entrando no destino como HTML — e o
 *       contrato do plugin; escapar dado de usuario nesse HTML e papel do Blade ({{ }}).
 *   - v5.0.1: 6 correcoes (analise de 2026-11-18), sem mudar a API:
 *       - [SEGURANCA] _token (CSRF) nao vai mais para a URL: modo 'window' e modo 'page'
 *         com GET removem o _token do envio (vinha do meta e de um @csrf no grupo).
 *       - zldFormClear so limpa quando a resposta e ok (antes limpava no .finally e o
 *         usuario perdia o que digitou quando a rede caia ou o servidor dava 422).
 *       - Resposta antiga nao sobrescreve a nova: no modo de substituicao do destino
 *         (sem append/before), um envio novo ao mesmo destino aborta o anterior
 *         (AbortController). Resultado abortado: dataResponse.aborted = true.
 *       - Chamada por JS sem clickedEl nao cria mais um <span> orfao no <body>.
 *       - Validacao barrando o envio devolve o botao ao estado coerente
 *         (aria-disabled e data-zld-busy acompanham a classe), via _releaseButton.
 *       - Arquivos no modo 'page' (POST) vao num <input type=file> real com
 *         enctype multipart; onde nao cabem (GET, 'window'), console.warn em vez
 *         de sumirem em silencio. O <form> temporario e removido apos o submit.
 *   - v5.0.0: [V2-F2] Migracao para JS puro (docs/ozi-ui-v2-contratos.md, dev-hard):
 *       - Motor 100% nativo: querySelector/querySelectorAll/classList/insertAdjacentHTML
 *         no lugar de jQuery; AJAX ja era via fetch (sem mudanca).
 *       - zldGetProgressBar/zldApplyTriggerState/renderToDestiny/handleHttpErrorHtml/
 *         limpeza pos-envio (zldFormClear) reescritos sem $().
 *       - Delegacao de clique/change/interativa nativa via addEventListener + closest()
 *         (blur trocado por focusout — blur nao faz bubble, delegacao precisa de bubble).
 *       - zldSafeById passa a retornar Element nativo (era jQuery) — nenhum consumidor
 *         externo encontrado (grep no plugin inteiro); alinha com o alias de mesmo nome
 *         que o ozi-helpers v1.1.0 ja expõe (eliminava a divergência entre os dois).
 *       - Nao emite CustomEvent proprio (nunca emitiu — apenas orquestra render/hooks);
 *         nenhuma mudanca de contrato de eventos aqui.
 *       - API publica inalterada: window.oziLoadData, window.__zldConf, window.zldConf
 *         (getter), aliases zld* e oziLoaddata (compat v0.x).
 *   - v4.0.5: [FIX-HOOKS] zldRenderDependencies passa a disparar OZI.hooks apos
 *     os hooks do zldConf. Garante que plugins registrados em OZI.hooks.afterRender
 *     (ex: component:select) re-inicializam em conteudo carregado por fetch,
 *     sem depender da ponte instalada pelo ozi.js em _bridgeHooks().
 *   - v4.0.4: [FIX-CSS] zldResponseValidClass/InvalidClass defaults corrigidos
 *     de 'is-valid'/'is-invalid' (BS5) para 'ozi-valid'/'ozi-invalid' (neutro OZI).
 *     Adicionado _zldClassMap() — le OZI.conf.classMap primeiro, com zldConf
 *     como fallback. Mesma filosofia do _classMap() dos componentes.
 *     Dev com tema 'bootstrap5' recebe 'is-valid'/'is-invalid' automaticamente
 *     via classMap — sem precisar configurar zldConf separadamente.
 *   - v4.0.3: [FIX-P1] Removido window.oziConf = oziConf — sobrescrevia o
 *     window.oziConf do ozi.js (core), descartando configuracoes de tema,
 *     lang e plugins silenciosamente. A funcao oziConf() interna do loaddata
 *     configura apenas zldConf — e de uso exclusivamente interno.
 *   - v4.0.2: Removido oziValidateContainer interna — delegado para OziCollector.collect()
 *   - v4.0.2: Removido zldSyncTriggerState duplicava logica do validate — usa collector
 *   - v4.0.2: Removido funcoes internas de validacao (400+ linhas)
 *   - v4.0.2: Mantido toda a logica de fetch, progress, busy, actions, bind, hooks
 *   - v4.0.2: Adicionado auto-carregamento do collector via _loadCollector()
 */

(function (window, document) {
    'use strict';

    if (window.__zld_inited) return;
    window.__zld_inited = true;


    // ---------------------------------------------
    // [1] AUTO-CARREGAMENTO DO COLLECTOR
    // Detecta o proprio diretorio e carrega
    // ozi-loaddata-collector.js antes de iniciar.
    // Mesmo padrao usado pelo ozi.js para subsistemas.
    // ---------------------------------------------

    function _loadCollector() {
        return new Promise(function (resolve) {
            // ja carregado
            if (window.OziCollector) { resolve(); return; }

            // detecta o diretorio do proprio script
            var selfUrl = (function () {
                var scripts = document.getElementsByTagName('script');
                for (var i = 0; i < scripts.length; i++) {
                    var src = scripts[i].src || '';
                    if (/ozi-loaddata\.js(\?|$)/.test(src)) {
                        return src.replace(/ozi-loaddata\.js(\?.*)?$/, '');
                    }
                }
                return '';
            })();

            var collectorUrl = selfUrl + 'ozi-loaddata-collector.js';

            // evita duplicata
            if (document.querySelector('script[src="' + collectorUrl + '"]')) {
                resolve(); return;
            }

            var s    = document.createElement('script');
            s.type   = 'text/javascript';
            s.src    = collectorUrl;
            s.async  = false;

            s.onload  = function () { resolve(); };
            s.onerror = function () {
                console.error('[oziLoadData] falha ao carregar ozi-loaddata-collector.js');
                resolve(); // nao quebra o boot — collect() vai avisar
            };

            document.head.appendChild(s);
        });
    }


    // ---------------------------------------------
    // [2] CONFIGURACAO GLOBAL
    // ---------------------------------------------

    var zldConf = {
        zldProgressBarGlobalOption: true,
        zldProgressBarGlobalClass:  'ozi-progress',
        zldProgressLoadingClass:    'ozi-progress-loading',
        zldProgressSuccessClass:    'ozi-progress-success',
        zldProgressErrorClass:      'ozi-progress-error',

        // [FIX-CSS] defaults neutros OZI — classMap do tema sobrescreve via _zldClassMap()
        zldResponseValidClass:   'ozi-valid',
        zldResponseInvalidClass: 'ozi-invalid',

        zldInteractiveValidation: true,
        zldInteractiveEvents:     'input change blur',

        zldButtonDisabledClass: 'ozi-disabled',
        zldButtonEnabledClass:  '',
        zldUseNativeDisabled:   false,
        zldAriaDisabled:        true,

        zldAlertClass:        'ozi-alert',
        zldAlertWarningClass: 'ozi-alert-warning',
        zldAlertDangerClass:  'ozi-alert-danger',
        zldAlertMetaClass:    'ozi-alert-meta',

        zldHooks: {
            beforeRender: [],
            afterRender:  []
        },

        zldLog: false
    };


    // ---------------------------------------------
    // [3] API DE CONFIGURACAO INTERNA
    // Uso exclusivo interno — configura apenas zldConf.
    // NAO exportado para window — o ponto unico de
    // configuracao global e window.oziConf do ozi.js.
    // ---------------------------------------------

    function _applyZldConf(conf) {
        conf = conf || {};

        var assign = function (key, confKey) {
            confKey = confKey || key;
            if (conf[confKey] !== undefined) zldConf[key] = conf[confKey];
        };

        assign('zldProgressBarGlobalOption');
        assign('zldProgressBarGlobalClass');
        assign('zldProgressLoadingClass');
        assign('zldProgressSuccessClass');
        assign('zldProgressErrorClass');
        assign('zldResponseValidClass');
        assign('zldResponseInvalidClass');
        assign('zldInteractiveValidation');
        assign('zldInteractiveEvents');
        assign('zldButtonDisabledClass');
        assign('zldButtonEnabledClass');
        assign('zldUseNativeDisabled');
        assign('zldAriaDisabled');
        assign('zldAlertClass');
        assign('zldAlertWarningClass');
        assign('zldAlertDangerClass');
        assign('zldAlertMetaClass');
        assign('zldLog');

        if (conf.zldHooks) {
            if (Array.isArray(conf.zldHooks.beforeRender)) {
                zldConf.zldHooks.beforeRender = conf.zldHooks.beforeRender;
            }
            if (Array.isArray(conf.zldHooks.afterRender)) {
                zldConf.zldHooks.afterRender = conf.zldHooks.afterRender;
            }
        }

        return zldConf;
    }


    // ---------------------------------------------
    // [4] HELPERS
    // ---------------------------------------------

    function zldParseBool(val) {
        if (val === undefined || val === null) return false;
        var s = String(val).trim().toLowerCase();
        return s === 'true' || s === '1' || s === 'on' || s === 'yes';
    }

    // [5.0.3] texto do dicionario (OZI.lang) com fallback pt-BR embutido (regra R11)
    function _t(key, fallback, params) {
        var lang = window.OZI && window.OZI.lang;
        var v = (lang && typeof lang.t === 'function') ? lang.t(key, params) : '';
        if (!v || v === key) {
            v = String(fallback || key).replace(/\{(\w+)\}/g, function (m, k) {
                return params && params[k] !== undefined ? params[k] : m;
            });
        }
        return v;
    }

    function _tStatus(status) {
        return _t('loadData.status', 'Status {status}', { status: status });
    }

    function zldGenerateId() {
        return 'zld-' + Date.now() + '-' + Math.floor(Math.random() * 10000);
    }

    function zldSafeById(id, log) {
        if (id && typeof id === 'string' && id.trim() !== '') {
            var el = document.getElementById(id);
            if (el) return el;
            if (log) console.warn('[oziLoadData] Elemento nao encontrado: #' + id);
        } else {
            if (log) console.warn('[oziLoadData] ID vazio passado para zldSafeById()');
        }
        return null;
    }

    // aplica/remove uma ou mais classes (string separada por espaco) num Element
    function _classListOp(el, classString, method) {
        if (!el || !classString) return;
        String(classString).trim().split(/\s+/).forEach(function (c) {
            if (c) el.classList[method](c);
        });
    }

    // Element ou Document que corresponde ao seletor, incluindo o proprio
    // escopo se ele mesmo casar (equivalente a $scope.find(sel).addBack(sel))
    function _matchSelfAndDescendants(scope, selector) {
        var found = Array.prototype.slice.call(scope.querySelectorAll(selector));
        if (scope.nodeType === 1 && scope.matches(selector)) found.unshift(scope);
        return found;
    }

    // ---------------------------------------------
    // _zldClassMap — le OZI.conf.classMap primeiro,
    // com zldConf como fallback.
    // Mesma filosofia do _classMap() dos componentes:
    // o tema ativo define as classes, zldConf e fallback.
    // ---------------------------------------------

    function _zldClassMap(key, zldFallback) {
        var conf   = window.OZI && window.OZI.conf;
        var mapped = conf && conf.classMap && conf.classMap[key];
        return mapped || zldFallback || '';
    }

    // flag de reentrada por fase — impede que um hook do afterRender
    // dispare outro afterRender antes do primeiro terminar (loop)
    var _renderRunning = { before: false, after: false };

    function zldRenderDependencies(root, loadData, phase) {
        if (!root) return;

        // protecao contra reentrada — corta o loop imediatamente
        if (_renderRunning[phase]) {
            if (loadData && loadData.zldLog) {
                console.warn('[oziLoadData] zldRenderDependencies reentrada bloqueada — phase:', phase);
            }
            return;
        }

        var hooks = (zldConf && zldConf.zldHooks) || {};
        var list  = phase === 'before' ? hooks.beforeRender : hooks.afterRender;

        _renderRunning[phase] = true;
        try {
            if (Array.isArray(list)) {
                list.forEach(function (fn) {
                    try {
                        if (typeof fn === 'function') fn(root, loadData);
                    } catch (e) {
                        if (loadData && loadData.zldLog) {
                            console.warn('[oziLoadData] Hook erro (' + phase + ')', e);
                        }
                    }
                });
            }
        } finally {
            _renderRunning[phase] = false;
        }

        // ── ponte OZI.hooks ───────────────────────────────────────────
        // Re-inicializa componentes OZI (ozi-select, ozi-editor, etc.) no
        // conteudo recem-injetado. Quando o boot e feito via @oziScripts
        // (OziAssets), a ponte zldConf.zldHooks -> OZI.hooks que o ozi.js
        // instala em _bridgeHooks() nao existe; sem isto, plugins registrados
        // em OZI.hooks.afterRender (ex: 'component:select') nunca disparam em
        // conteudo carregado por fetch — o ozi-select nao inicializa no offcanvas.
        var OZI     = window.OZI;
        var channel = OZI && OZI.hooks &&
            (phase === 'before' ? OZI.hooks.beforeRender : OZI.hooks.afterRender);

        if (channel && typeof channel.run === 'function') {
            try {
                channel.run(root, loadData);
            } catch (e) {
                if (loadData && loadData.zldLog) {
                    console.warn('[oziLoadData] OZI.hooks.run erro (' + phase + ')', e);
                }
            }
        }
    }

    function zldParseList(raw) {
        return window.OziCollector
            ? window.OziCollector.parseList(raw)
            : (Array.isArray(raw) ? raw : (raw ? String(raw).split(',').map(function (x) { return x.trim(); }).filter(Boolean) : []));
    }

    function zldNormalizeDomId(v) {
        return window.OziCollector
            ? window.OziCollector.normalizeDomId(v)
            : String(v == null ? '' : v).trim().replace(/^['"]|['"]$/g, '').replace(/^#/, '');
    }

    /* [5.0.2, SEGURANCA] titulo e meta do alerta sao TEXTO. O titulo pode ser o
       `json.message` do servidor, que costuma repetir o que o usuario digitou
       ("O nome <x> e invalido"); antes entrava cru no HTML e executava. */
    var _zldEscMap = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    function _zldEscape(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return _zldEscMap[c]; }); }

    function zldBuildAlertHtml(type, title, meta) {
        var isDanger    = String(type || '').toLowerCase() === 'danger';
        var alertClass  = [
            zldConf.zldAlertClass,
            isDanger ? zldConf.zldAlertDangerClass : zldConf.zldAlertWarningClass
        ].filter(Boolean).join(' ');

        return '<div class="' + _zldEscape(alertClass) + '">' +
            '<b>' + _zldEscape(title || '') + '</b>' +
            (meta ? '<div class="' + _zldEscape(zldConf.zldAlertMetaClass) + '">' + _zldEscape(meta) + '</div>' : '') +
            '</div>';
    }

    /* [5.0.2, SEGURANCA] o token CSRF da sessao so vai para a MESMA ORIGEM. Antes o
       header X-CSRF-TOKEN e o _token no corpo seguiam para qualquer zldUrl — uma URL de
       outro dominio (ou `//host`) recebia o token da sessao do usuario. */
    function _zldSameOrigin(url) {
        try { return new URL(String(url || ''), window.location.href).origin === window.location.origin; }
        catch (e) { return false; }
    }

    // [5.0.1] envio em andamento por destino (modo de substituicao): o novo aborta o anterior
    var _inflight = {};

    // [5.0.1] devolve o botao ao estado coerente com a validade atual dele: classe,
    // aria-disabled e data-zld-busy andam juntos (antes a classe saia e o aria ficava).
    function _releaseButton(button) {
        var stillInvalid = button.getAttribute('data-zld-disabled') === 'true';

        if (zldConf.zldButtonDisabledClass) _classListOp(button, zldConf.zldButtonDisabledClass, stillInvalid ? 'add' : 'remove');
        if (zldConf.zldButtonEnabledClass)  _classListOp(button, zldConf.zldButtonEnabledClass,  stillInvalid ? 'remove' : 'add');
        if (zldConf.zldAriaDisabled)        button.setAttribute('aria-disabled', stillInvalid ? 'true' : 'false');

        button.setAttribute('data-zld-busy', 'false');
    }

    function _isFile(value) {
        return typeof Blob === 'function' && value instanceof Blob;
    }

    // falha alto: arquivo que nao cabe no modo de envio nao some em silencio
    function _warnFileDropped(field, where) {
        console.warn('[oziLoadData] arquivo do campo "' + field + '" NAO foi enviado: ' + where +
            ' nao transporta arquivos. Use zldMode "fetch" ou "page" com POST.');
    }


    // ---------------------------------------------
    // [5] PROGRESS BAR
    // ---------------------------------------------

    function zldGetProgressBar() {
        var cls = zldConf.zldProgressBarGlobalClass;
        var bar = document.querySelector('.' + cls);

        if (!bar) {
            bar = document.createElement('div');
            bar.className = cls;
            var inner = document.createElement('div');
            inner.className = 'ozi-progress-bar';
            bar.appendChild(inner);
            document.body.insertBefore(bar, document.body.firstChild);
        }

        return bar;
    }

    function zldProgressStart() {
        if (!zldConf.zldProgressBarGlobalOption) return;
        var bar = zldGetProgressBar();
        _classListOp(bar, zldConf.zldProgressSuccessClass, 'remove');
        _classListOp(bar, zldConf.zldProgressErrorClass,   'remove');
        _classListOp(bar, zldConf.zldProgressLoadingClass, 'add');
    }

    function zldProgressFinish(success) {
        if (!zldConf.zldProgressBarGlobalOption) return;
        var bar         = zldGetProgressBar();
        var finishClass = success !== false
            ? zldConf.zldProgressSuccessClass
            : zldConf.zldProgressErrorClass;

        _classListOp(bar, zldConf.zldProgressLoadingClass, 'remove');
        _classListOp(bar, finishClass, 'add');

        setTimeout(function () {
            _classListOp(bar, finishClass, 'remove');
        }, 600);
    }


    // ---------------------------------------------
    // [6] COLETA — delega para OziCollector
    // ---------------------------------------------

    function _collect(config) {
        if (!window.OziCollector) {
            console.error('[oziLoadData] OziCollector nao disponivel. Verifique se ozi-loaddata-collector.js carregou.');
            return {
                formData:        config.formData || new FormData(),
                data:            {},
                isValid:         false,
                invalidFields:   [],
                ldValidate:      1,
                zldValidateName: ''
            };
        }

        return window.OziCollector.collect({
            zldCatchGroupId:  config.zldCatchGroupId,
            zldCatchItemName: config.zldCatchItemName,
            formData:         config.formData,
            silent:           config.silent,
            log:              config.log
        });
    }


    // ---------------------------------------------
    // [7] VALIDACAO INTERATIVA
    // ---------------------------------------------

    function _readTriggerConfig(el) {
        return {
            zldCatchGroupId:  zldParseList(
                el.dataset.zldCatchGroupId || el.getAttribute('data-zld-catch-group-id')
            ),
            zldCatchItemName: zldParseList(
                el.dataset.zldCatchItemName || el.dataset.ldCatchItemName
            ),
            // [5.0.3] zldParseBool: JSON.parse quebrava com `yes`/`on`
            log: zldParseBool(el.dataset.zldLog)
        };
    }

    function zldApplyTriggerState(el, isValid) {
        var valid = !!isValid;

        if (!el.hasAttribute('data-zld-show-errors')) {
            el.setAttribute('data-zld-show-errors', 'false');
        }

        el.setAttribute('data-zld-valid',    valid ? 'true' : 'false');
        el.setAttribute('data-zld-disabled', valid ? 'false' : 'true');

        if (zldConf.zldAriaDisabled) {
            el.setAttribute('aria-disabled', valid ? 'false' : 'true');
        }

        if (zldConf.zldButtonDisabledClass) {
            _classListOp(el, zldConf.zldButtonDisabledClass, valid ? 'remove' : 'add');
        }

        if (zldConf.zldButtonEnabledClass) {
            _classListOp(el, zldConf.zldButtonEnabledClass, valid ? 'add' : 'remove');
        }

        if (zldConf.zldUseNativeDisabled === true) {
            el.disabled = !valid;
        }
    }

    function _fieldMatchesTrigger(field, triggerConfig) {
        if (!field || !triggerConfig) return false;

        var fieldName = String(field.name || '').trim();

        var insideGroup = triggerConfig.zldCatchGroupId.some(function (rawId) {
            var id = zldNormalizeDomId(rawId);
            if (!id) return false;
            var container = document.getElementById(id);
            return !!(container && container.contains(field));
        });

        if (insideGroup) return true;

        return triggerConfig.zldCatchItemName.some(function (item) {
            if (!item || String(item).indexOf(':') !== -1) return false;
            return String(item).trim() === fieldName;
        });
    }

    function _evalTriggerState(triggerEl) {
        var validate = window.OZI && window.OZI.modules && window.OZI.modules.validate;
        if (!validate) return;

        var cfg = _readTriggerConfig(triggerEl);

        var result = _collect({
            zldCatchGroupId:  cfg.zldCatchGroupId,
            zldCatchItemName: cfg.zldCatchItemName,
            silent:           true,
            log:              cfg.log
        });

        zldApplyTriggerState(triggerEl, result.isValid);
    }

    function _evalAllTriggers(scope) {
        var root = scope || document;
        _matchSelfAndDescendants(root, '[data-zld-url]').forEach(function (el) {
            _evalTriggerState(el);
        });
    }

    function zldSyncRelatedTriggers(field) {
        var validate = window.OZI && window.OZI.modules && window.OZI.modules.validate;
        if (!validate || typeof validate.field !== 'function') return;

        var triggers = Array.prototype.slice.call(document.querySelectorAll('[data-zld-url]'));

        var belongs = triggers.some(function (trigger) {
            return _fieldMatchesTrigger(field, _readTriggerConfig(trigger));
        });

        if (!belongs) return;

        validate.field(field);

        triggers.forEach(function (trigger) {
            if (_fieldMatchesTrigger(field, _readTriggerConfig(trigger))) {
                _evalTriggerState(trigger);
            }
        });
    }

    function zldInitInteractiveValidation(scope) {
        var root = scope || document;

        _matchSelfAndDescendants(root, '[data-zld-url]').forEach(function (el) {
            el.setAttribute('data-zld-show-errors', 'false');
            el.setAttribute('data-zld-busy',        'false');

            _evalTriggerState(el);
        });
    }


    // ---------------------------------------------
    // [8] ACTIONS
    // ---------------------------------------------

    function zldActions(actionsArr, ctx) {
        if (!Array.isArray(actionsArr) || !actionsArr.length) return;

        var actionsModule = window.OZI && window.OZI.modules && window.OZI.modules.actions;
        if (actionsModule && typeof actionsModule.run === 'function') {
            actionsModule.run(actionsArr, ctx);
            return;
        }

        console.warn('[oziLoadData] OZI.modules.actions indisponivel — executando fallback basico.');
        actionsArr.forEach(function (action) {
            if (!action || !action.type) return;
            try {
                if (action.type === 'redirect' && action.url) {
                    window.location.href = action.url;
                } else if (action.type === 'reload') {
                    window.location.reload();
                }
            } catch (e) {
                console.error('[oziLoadData] zldActions fallback erro:', e);
            }
        });
    }


    // ---------------------------------------------
    // [9] oziLoadData — funcao principal
    // ---------------------------------------------

    function oziLoadData(data, loadAttribute, clickedEl) {
        data = data || null;

        var formData = new FormData();

        var dataResponse = {
            perm: 0, isJson: false, ok: false,
            status: 0, data: null, html: null, error: null, aborted: false
        };

        var loadData = {
            zldLog: zldParseBool(data && (data.zldLog || data.ldLog)),

            zldUrl:           (data && (data.zldUrl           || data.ldUrl))           || '',
            zldDestinyId:     (data && (data.zldDestinyId      || data.ldDestinyId))     || '',
            zldDestinyAppend: zldParseBool(data && (data.zldDestinyAppend || data.ldDestinyAppend)),
            zldDestinyBefore: zldParseBool(data && (data.zldDestinyBefore || data.ldDestinyBefore)),

            zldCatchGroupId:  data && (data.zldCatchGroupId  || data.ldCatchGroupId),
            zldCatchItemName: data && (data.zldCatchItemName || data.ldCatchItemName || data.ldCatchItenName),

            zldMode:           (data && (data.zldMode           || data.ldWay))            || 'fetch',
            zldModeMethod:     (data && (data.zldModeMethod     || data.ldWayPageMethod))  || 'POST',
            zldModePageTarget: (data && (data.zldModePageTarget || data.ldWayPageTarget))  || '_self',

            zldFormClear:    zldParseBool(data && (data.zldFormClear   || data.ldFormClear)),
            zldFormBusy:     zldParseBool(data && (data.zldFormBusy    || data.ldBusy)),
            zldReloadScript: zldParseBool(data && (data.zldReloadScript || data.ldReload)),
            zldExpectJson:   zldParseBool(data && (data.zldExpectJson  || data.ldExpectJson)),
            zldApi:          zldParseBool(data && (data.zldApi         || data.ldApi)),

            zldJson:     data && data.zldJson,
            zldCheckbox: data && (data.zldCheckbox || data.ldCheckbox),
            zldFiles:    (data && Array.isArray(data.zldFiles)) ? data.zldFiles : []
        };

        if (loadData.zldLog) console.log('[oziLoadData] loadData:', loadData);

        loadData.zldCatchGroupId  = zldParseList(loadData.zldCatchGroupId);
        loadData.zldCatchItemName = zldParseList(loadData.zldCatchItemName);

        // [5.0.1] sem clickedEl (chamada por JS) nao cria mais um <span> no <body>:
        // cada chamada deixava um elemento orfao. zldId continua existindo (ctx das actions).
        var elementData = clickedEl || null;
        if (elementData && (!elementData.id || elementData.id.trim() === '')) {
            elementData.id = zldGenerateId();
        }
        loadData.zldId = elementData ? elementData.id : 'zld-script-' + zldGenerateId();

        var button = elementData ? zldSafeById(loadData.zldId, loadData.zldLog) : null;

        // ── busy state ────────────────────────────────────────────
        if (loadData.zldFormBusy === true && button) {
            var disabledClass = zldConf.zldButtonDisabledClass || '';
            if (disabledClass && button.classList.contains(disabledClass)) return { perm: 1 };

            if (disabledClass)                  _classListOp(button, disabledClass, 'add');
            if (zldConf.zldButtonEnabledClass) _classListOp(button, zldConf.zldButtonEnabledClass, 'remove');
            if (zldConf.zldAriaDisabled)       button.setAttribute('aria-disabled', 'true');
            button.setAttribute('data-zld-busy', 'true');
        }

        // ── coleta via collector ──────────────────────────────────
        var collected = _collect({
            zldCatchGroupId:  loadData.zldCatchGroupId,
            zldCatchItemName: loadData.zldCatchItemName,
            formData:         formData,
            silent:           false,
            log:              loadData.zldLog
        });

        formData = collected.formData;
        loadData.zldValidateName = collected.zldValidateName;

        // ── zldJson ───────────────────────────────────────────────
        if (loadData.zldJson) {
            try {
                var arr = Array.isArray(loadData.zldJson)
                    ? loadData.zldJson
                    : JSON.parse(loadData.zldJson);
                arr.forEach(function (row, i) {
                    formData.append('zldJson[' + i + ']', JSON.stringify(row));
                });
            } catch (e) {
                if (loadData.zldLog) console.warn('[oziLoadData] zldJson invalido:', loadData.zldJson);
            }
        }

        // ── CSRF ──────────────────────────────────────────────────
        // [5.0.1][SEGURANCA] o _token so viaja no CORPO de um envio nao-GET. Em 'window'
        // (sempre query string) e em 'page' com GET ele ia para a URL: historico, logs do
        // servidor e Referer. Remove tambem o _token coletado de um @csrf dentro do grupo.
        var csrfMeta    = document.querySelector('meta[name="csrf-token"]');
        var token       = csrfMeta ? csrfMeta.getAttribute('content') : null;
        var sendMethod  = (loadData.zldModeMethod || 'POST').toUpperCase();
        var tokenInBody = (loadData.zldMode === 'fetch' || loadData.zldMode === 'page') && sendMethod !== 'GET' &&
                          _zldSameOrigin(loadData.zldUrl);

        if (!tokenInBody) {
            formData.delete('_token');
        } else if (token && !formData.has('_token')) {
            formData.append('_token', token);
        }

        // ── arquivos ──────────────────────────────────────────────
        if (Array.isArray(loadData.zldFiles) && loadData.zldFiles.length) {
            loadData.zldFiles.forEach(function (entry) {
                if (!entry || !entry.name || !entry.file) return;
                var fieldName = String(entry.name).trim();
                if (!fieldName) return;
                var filename  = entry.filename ? String(entry.filename).trim() : '';
                if (filename) {
                    formData.append(fieldName, entry.file, filename);
                } else {
                    formData.append(fieldName, entry.file);
                }
            });
        }

        // ── bloqueio de validacao ─────────────────────────────────
        if (!collected.isValid) {
            // [5.0.1] antes so tirava a classe: aria-disabled e data-zld-busy ficavam "true"
            // e o leitor de tela seguia anunciando o botao como desabilitado.
            if (button && button.getAttribute('data-zld-busy') === 'true') _releaseButton(button);
            dataResponse.perm = collected.ldValidate;
            return dataResponse;
        }

        var v_url = loadData.zldUrl;

        // [5.0.1] resposta antiga nao sobrescreve a nova: so no modo de SUBSTITUICAO do
        // destino. Com append/before cada resposta acrescenta conteudo (ex.: "carregar
        // mais") e abortar a anterior perderia dados.
        var destKey    = loadData.zldDestinyId || '';
        var replaces   = !!destKey && !loadData.zldDestinyAppend && !loadData.zldDestinyBefore;
        var controller = (replaces && loadData.zldMode === 'fetch' && typeof AbortController === 'function')
            ? new AbortController()
            : null;

        if (controller) {
            if (_inflight[destKey]) _inflight[destKey].abort();
            _inflight[destKey] = controller;
        }

        var isAborted = function () { return !!(controller && controller.signal.aborted); };

        zldProgressStart();

        var finishUi = function (success) {
            // abortado: a barra de progresso pertence ao envio mais novo, nao mexe nela
            if (!isAborted()) zldProgressFinish(success !== false);

            if (button) {
                setTimeout(function () { _releaseButton(button); }, 400);
            }
        };

        var renderToDestiny = function (html) {
            if (isAborted()) return;

            var ld_destiny = loadData.zldDestinyId;
            if (!ld_destiny) return;

            var destiny = document.getElementById(ld_destiny);
            if (!destiny) {
                if (loadData.zldLog) console.warn('[oziLoadData] destino nao encontrado:', ld_destiny);
                return;
            }

            var root = destiny;

            zldRenderDependencies(root, loadData, 'before');

            if (loadData.zldDestinyAppend)      destiny.insertAdjacentHTML('beforeend', html);
            else if (loadData.zldDestinyBefore) destiny.insertAdjacentHTML('beforebegin', html);
            else                                destiny.innerHTML = html;

            zldRenderDependencies(root, loadData, 'after');
        };

        var handleHttpErrorHtml = function (status, html) {
            if (isAborted()) return;
            renderToDestiny(zldBuildAlertHtml('warning', _t('loadData.error', 'Erro ao carregar.'), _tStatus(status)));

            var titleEl = document.getElementById('logErrorLaravelOziTitle');
            if (titleEl) titleEl.textContent = String(status);

            /* [5.0.2, SEGURANCA] a pagina de erro do servidor (ex.: debug do Laravel) pode
               repetir o que o usuario enviou. Antes ia para o body de um iframe de MESMA
               origem via innerHTML: um <img onerror> ali executava com acesso a pagina.
               Agora o iframe recebe `sandbox` (sem allow-scripts) e o HTML por srcdoc. */
            var iframe = document.getElementById('logErrorLaravelOzi');
            if (iframe) {
                iframe.setAttribute('sandbox', '');
                iframe.setAttribute('srcdoc', String(html == null ? '' : html));
            }
        };

        // ── modos de envio ────────────────────────────────────────

        if (loadData.zldMode === 'fetch') {
            var method    = (loadData.zldModeMethod || 'POST').toUpperCase();
            var wantsJson = loadData.zldApi === true || loadData.zldExpectJson === true || method !== 'GET';

            var headers = {
                'X-Requested-With': 'XMLHttpRequest',
                'X-ZLD':            'true',
                'Accept':           wantsJson ? 'application/json' : 'text/html, */*;q=0.8'
            };

            var csrf = document.querySelector('meta[name="csrf-token"]');
            if (csrf && _zldSameOrigin(v_url)) headers['X-CSRF-TOKEN'] = csrf.getAttribute('content');

            var fetchOptions = method === 'GET'
                ? { method: method, headers: headers }
                : { method: method, headers: headers, body: formData };

            if (controller) fetchOptions.signal = controller.signal;

            return fetch(v_url, fetchOptions)
                .then(function (response) {
                    dataResponse.ok     = response.ok;
                    dataResponse.status = response.status;

                    // superado por um envio mais novo enquanto o servidor respondia
                    if (isAborted()) { dataResponse.aborted = true; return dataResponse; }

                    var ct = String(response.headers.get('content-type') || '').toLowerCase();
                    dataResponse.isJson = ct.indexOf('application/json') !== -1;

                    if (dataResponse.isJson) {
                        return response.json().then(function (json) {
                            dataResponse.data = json;

                            if (isAborted()) { dataResponse.aborted = true; return dataResponse; }

                            if (loadData.zldLog) {
                                console.log('[oziLoadData] JSON response:', { status: response.status, ok: response.ok, json: json });
                            }

                            if (json && Array.isArray(json.actions)) {
                                zldActions(json.actions, { loadData: loadData, response: response, json: json });
                            }

                            if (!response.ok && !(json && json.actions && json.actions.length)) {
                                renderToDestiny(zldBuildAlertHtml(
                                    'warning',
                                    (json && json.message) || _t('loadData.processError', 'Erro ao processar.'),
                                    _tStatus(response.status)
                                ));
                            }

                            return dataResponse;
                        }).catch(function (err) {
                            dataResponse.error = err;
                            if (isAborted()) { dataResponse.aborted = true; return dataResponse; }
                            renderToDestiny(zldBuildAlertHtml('danger', _t('loadData.invalidJson', 'Resposta JSON inválida.'),
                                _t('loadData.invalidJsonHint', 'Verifique o retorno da rota.')));
                            return dataResponse;
                        });
                    }

                    return response.text().then(function (html) {
                        dataResponse.html = html;
                        if (isAborted()) { dataResponse.aborted = true; return dataResponse; }
                        if (!response.ok) { handleHttpErrorHtml(response.status, html); return dataResponse; }
                        renderToDestiny(html);
                        return dataResponse;
                    });
                })
                .catch(function (err) {
                    dataResponse.error = err;
                    if (isAborted()) { dataResponse.aborted = true; return dataResponse; }
                    if (loadData.zldLog) console.error('[oziLoadData] fetch falhou:', err);
                    renderToDestiny(zldBuildAlertHtml('danger', _t('loadData.network', 'Não foi possível carregar.'),
                        _t('loadData.networkHint', 'Verifique sua conexão.')));
                    return dataResponse;
                })
                .finally(function () {
                    if (controller && _inflight[destKey] === controller) delete _inflight[destKey];

                    finishUi(dataResponse.ok);

                    // [5.0.1] so limpa com resposta ok: antes limpava no erro de rede e no 422,
                    // e o usuario perdia o que tinha digitado.
                    if (loadData.zldFormClear && dataResponse.ok && !dataResponse.aborted) {
                        (loadData.zldCatchGroupId || []).forEach(function (groupId) {
                            if (!groupId) return;
                            var group = document.getElementById(groupId);
                            if (!group) return;

                            formData.forEach(function (value, key) {
                                var inputs = group.querySelectorAll('[name="' + key + '"]');
                                inputs.forEach(function (input) {
                                    if (input.type !== 'hidden') {
                                        // [FIX-CSS] usa _zldClassMap para respeitar o tema ativo
                                        _classListOp(input, _zldClassMap('valid',   zldConf.zldResponseValidClass),   'remove');
                                        _classListOp(input, _zldClassMap('invalid', zldConf.zldResponseInvalidClass), 'remove');
                                        input.value = '';
                                    }
                                });
                            });
                        });
                    }
                });

        } else if (loadData.zldMode === 'window') {
            var qs = '';
            formData.forEach(function (value, key) {
                // [5.0.1] arquivo nao cabe numa query string: avisa em vez de enviar "[object File]"
                if (_isFile(value)) { _warnFileDropped(key, "zldMode 'window'"); return; }
                qs += encodeURIComponent(key) + '=' + encodeURIComponent(value) + '&';
            });
            window.open(loadData.zldUrl + '?' + qs, '_blank', 'noopener,noreferrer');
            finishUi();

        } else if (loadData.zldMode === 'page') {
            var form = document.createElement('form');
            form.method = sendMethod;
            form.target = loadData.zldModePageTarget || '_self';
            form.action = loadData.zldUrl;

            formData.forEach(function (value, key) {
                var input = document.createElement('input');
                input.name = key;

                if (_isFile(value)) {
                    // [5.0.1] antes virava um hidden com "[object File]". Com POST vai num
                    // <input type=file> de verdade (DataTransfer); com GET nao ha como enviar.
                    if (sendMethod === 'GET' || typeof DataTransfer !== 'function') {
                        _warnFileDropped(key, "zldMode 'page' com GET");
                        return;
                    }
                    var dt = new DataTransfer();
                    dt.items.add(value);
                    input.type  = 'file';
                    input.files = dt.files;
                    form.enctype = 'multipart/form-data';
                } else {
                    input.type  = 'hidden';
                    input.value = value;
                }
                form.appendChild(input);
            });

            document.body.appendChild(form);
            form.submit();
            // com target _self a pagina navega; com _blank o <form> ficava no DOM para sempre
            setTimeout(function () { if (form.parentNode) form.parentNode.removeChild(form); }, 0);
            finishUi();

        } else {
            if (loadData.zldLog) console.warn('[oziLoadData] zldMode invalido:', loadData.zldMode);
            finishUi();
        }

        dataResponse.perm = collected.ldValidate;
        return dataResponse;
    }


    // ---------------------------------------------
    // [10] BIND AUTOMATICO
    // ---------------------------------------------

    function _handleDispatch(el, e) {
        // [5.0.3] zldParseBool: JSON.parse lancava SyntaxError com `yes`/`on` e o clique morria
        var zldLog = zldParseBool(el.dataset.zldLog);

        var attributes = {
            zldUrl:            el.dataset.zldUrl,
            zldDestinyId:      el.dataset.zldDestinyId,
            // [5.0.3] lidos do HTML (antes so pela chamada por JS)
            zldDestinyAppend:  el.dataset.zldDestinyAppend,
            zldDestinyBefore:  el.dataset.zldDestinyBefore,
            zldCatchGroupId:   el.dataset.zldCatchGroupId || el.getAttribute('data-zld-catch-group-id'),
            zldCatchItemName:  el.dataset.zldCatchItemName || el.dataset.ldCatchItemName,
            zldMode:           el.dataset.zldMode   || el.dataset.ldWay  || 'fetch',
            zldModeMethod:     el.dataset.zldModeMethod,
            zldModePageTarget: el.dataset.zldModePageTarget,
            zldFormClear:      el.dataset.zldFormClear,
            zldFormBusy:       el.dataset.zldFormBusy === 'true',
            zldReloadScript:   el.dataset.zldReloadScript === 'true',
            zldJson:           el.dataset.zldJson,
            zldCheckbox:       el.dataset.zldCheckbox,
            zldExpectJson:     el.dataset.zldExpectJson,
            zldApi:            el.dataset.zldApi,
            zldLog:            zldLog
        };

        if (zldConf.zldInteractiveValidation === true) {
            el.setAttribute('data-zld-show-errors', 'true');

            var cfg = _readTriggerConfig(el);
            var result = _collect({
                zldCatchGroupId:  cfg.zldCatchGroupId,
                zldCatchItemName: cfg.zldCatchItemName,
                silent:           false,
                log:              cfg.log
            });

            if (zldLog) console.log('[oziLoadData] validacao no clique:', result);

            if (!result || result.isValid !== true) {
                e.preventDefault();
                e.stopPropagation();
                return;
            }
        }

        oziLoadData(attributes, null, el);
    }

    document.addEventListener('click', function (e) {
        var el = e.target.closest('[data-zld-url]');
        if (!el) return;
        _handleDispatch(el, e);
    });

    document.addEventListener('change', function (e) {
        var el = e.target.closest('select[data-zld-url]');
        if (!el) return;
        _handleDispatch(el, e);
    });


    // ---------------------------------------------
    // [11] BIND INTERATIVO DE CAMPOS
    // ---------------------------------------------

    var _syncDebounceTimer = null;

    function _onInteractiveFieldEvent(e) {
        if (zldConf.zldInteractiveValidation !== true) return;
        var field = e.target;
        if (!field.matches('input, select, textarea')) return;

        clearTimeout(_syncDebounceTimer);
        _syncDebounceTimer = setTimeout(function () {
            zldSyncRelatedTriggers(field);
        }, 150);
    }

    // 'focusout' no lugar de 'blur' — blur nao faz bubble, delegacao precisa de bubble
    document.addEventListener('input',    _onInteractiveFieldEvent);
    document.addEventListener('change',   _onInteractiveFieldEvent);
    document.addEventListener('focusout', _onInteractiveFieldEvent);


    // ---------------------------------------------
    // [12] INICIALIZACAO
    // Movida para dentro do [14] BOOT — garante que
    // OziCollector ja esta disponivel antes de rodar.
    // ---------------------------------------------


    // ---------------------------------------------
    // [13] EXPORTS PUBLICOS
    // ---------------------------------------------

    window.__zldConf = zldConf;

    try {
        Object.defineProperty(window, 'zldConf', {
            get: function () { return zldConf; },
            configurable: true
        });
    } catch (e) {
        // ozi.js ja definiu como getter — ok
    }

    // [FIX-P1] window.oziConf NAO e mais exportado aqui.
    // A funcao _applyZldConf() e uso interno — configura apenas zldConf.
    // O ponto unico de configuracao global e window.oziConf do ozi.js,
    // que delega para OziConf.apply() e atualiza OZI.conf (tema, lang, plugins).
    // Exportar oziConf aqui sobrescrevia o oziConf do core apos loadPlugins().

    /* [5.1.0, N8] gancho do OZI.inspect (core/ozi-inspect.js): só leitura. O loaddata se expõe só
       no window (oziLoadData), não em OZI.modules; o inspect procura o gancho aqui. */
    oziLoadData.inspect = function (el) {
        if (!el || el.nodeType !== 1) return { mounted: false };
        var has = false;
        for (var i = 0; i < el.attributes.length; i++) {
            if (el.attributes[i].name.indexOf('data-zld-') === 0) { has = true; break; }
        }
        if (!has) return { mounted: false };
        return { mounted: true, state: {
            busy:         el.getAttribute('data-zld-busy') === 'true',
            ariaDisabled: el.getAttribute('aria-disabled') === 'true',
            collector:    !!window.OziCollector
        } };
    };

    window.oziLoadData          = oziLoadData;

    // alias deprecado
    Object.defineProperty(window, 'oziLoaddata', {
        get: function () {
            if (zldConf.zldLog) {
                console.warn('[oziLoadData] window.oziLoaddata deprecado. Use window.oziLoadData (D maiusculo).');
            }
            return oziLoadData;
        },
        configurable: true
    });

    window.zldActions               = zldActions;
    window.zldRenderDependencies    = zldRenderDependencies;
    window.zldParseBool             = zldParseBool;
    window.zldGenerateId            = zldGenerateId;
    window.zldSafeById              = zldSafeById;
    window.zldParseList             = zldParseList;
    window.zldNormalizeDomId        = zldNormalizeDomId;
    window.zldApplyTriggerState     = zldApplyTriggerState;
    window.zldSyncRelatedTriggers   = zldSyncRelatedTriggers;
    window.zldInitInteractiveValidation = zldInitInteractiveValidation;
    window.zldEvalAllTriggers           = _evalAllTriggers;


    // ---------------------------------------------
    // [14] BOOT
    //
    // _loadCollector() e async — carrega ozi-loaddata-collector.js
    // via <script> injetado no head.
    //
    // A inicializacao interativa (zldInitInteractiveValidation) e o
    // registro do hook afterRender ficam DENTRO do .then() para garantir
    // que OziCollector ja existe antes de _collect() ser chamado.
    // ---------------------------------------------

    function _initReady() {
        zldInitInteractiveValidation(document);
    }

    _loadCollector().then(function () {
        if (zldConf.zldLog) console.log('[oziLoadData] collector pronto. Iniciando validacao interativa...');

        // inicializacao segura — OziCollector garantido aqui
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', _initReady);
        } else {
            _initReady();
        }

        // hook afterRender — re-init em conteudo dinamico
        zldConf.zldHooks.afterRender.push(function (root) {
            zldInitInteractiveValidation(root);
        });

        if (zldConf.zldLog) console.log('[oziLoadData] boot concluido.');
    });

})(window, document);
