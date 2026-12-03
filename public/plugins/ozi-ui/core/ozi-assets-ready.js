/**
 *  ------------------------------------------
 *  ozi-assets-ready
 *  ------------------------------------------
 *  Ver: 1.1.0
 *  2026-12-02
 *
 *  v1.1.0 (pacote 2.14.0) — dispara a fila do `OZI.ready(fn)` (criado pelo core/ozi-assets-boot.js
 *    1.2.0) logo depois de subir OZI.isReady, como o ozi.js faz: cada callback recebe o OZI, e um
 *    callback que lança vira aviso no console sem impedir os outros.
 *
 *  v1.0.0 — fim do boot do caminho @oziScripts, antes um <script> inline do OziAssets.php.
 *    Mesmo motivo do core/ozi-assets-boot.js ([OZI-11]): no `wire:navigate` o inline rodava
 *    antes dos plugins e do ozi-hooks, então `OZI.hooks._boot()` não era chamado (os hooks do
 *    Livewire ficavam desligados) e OZI.isReady subia cedo demais.
 *
 * Responsabilidade: depois dos plugins, liga os hooks do Livewire (`OZI.hooks._boot()`),
 * sobe OZI.isReady e chama os callbacks do OZI.ready(). Espera o DOMContentLoaded na carga normal
 * (o @livewireScripts costuma vir depois do @oziScripts e o window.Livewire só existe aí).
 *
 * Carregado SÓ pelo @oziScripts, por último.
 */

(function (window, document) {
    'use strict';

    function ready() {
        var OZI = window.OZI;
        if (!OZI) return;
        if (OZI.hooks && typeof OZI.hooks._boot === 'function') OZI.hooks._boot();
        OZI.isReady = true;

        var fila = OZI._readyCallbacks || [];
        OZI._readyCallbacks = [];
        fila.forEach(function (fn) {
            try { fn(OZI); }
            catch (e) { if (window.console) console.warn('[OZI] erro em OZI.ready() callback:', e); }
        });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready);
    else setTimeout(ready, 0);

})(window, document);
