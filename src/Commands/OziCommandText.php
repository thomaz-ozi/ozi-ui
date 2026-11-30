<?php

namespace OziUI\Core\Commands;

use OziUI\Core\OziAssets;

/**
 * Texto dos comandos `ozi:check` e `ozi:upgrade` no idioma do app (2.12.1).
 *
 * O idioma vem do `--lang=` ou do locale do Laravel, normalizado pela mesma regra dos dicionários
 * do JS (`OziAssets::normalizeLocale`): pt-BR, en ou es; qualquer outro cai no inglês.
 * As mensagens vivem em `lang/{locale}.php` ao lado deste arquivo; chave ausente num idioma cai no
 * inglês e, por fim, na própria chave (aparece no output, nunca quebra o comando).
 *
 * As dicas que vêm do registro dos manifestos (`core/ozi-attrs.json`, ex.: "receitas Alpine")
 * são dado do registro e saem como estão.
 */
trait OziCommandText
{
    /** @var array<string,array<string,string>> */
    private static array $oziTextCache = [];

    /**
     * Locale das mensagens: o --lang= vence o do app. Sem cache no objeto de propósito: o Laravel
     * reaproveita a mesma instância do comando entre chamadas (Artisan::call, `$this->call`), e um
     * locale guardado vazaria de uma execução para a outra.
     */
    protected function textLocale(): string
    {
        $forced = ($this->input !== null && $this->input->hasOption('lang')) ? $this->option('lang') : null;
        $raw    = is_string($forced) && $forced !== '' ? $forced : (string) app()->getLocale();

        return OziAssets::normalizeLocale($raw);
    }

    /** Mensagem `$key` com os `{placeholders}` trocados. */
    protected function t(string $key, array $params = [], ?string $locale = null): string
    {
        $locale = $locale ?? $this->textLocale();
        $text   = self::oziMessages($locale)[$key] ?? self::oziMessages('en')[$key] ?? $key;

        $pairs = [];
        foreach ($params as $k => $v) {
            $pairs['{' . $k . '}'] = (string) $v;
        }

        return strtr($text, $pairs);
    }

    /** @return array<string,string> */
    private static function oziMessages(string $locale): array
    {
        if (!isset(self::$oziTextCache[$locale])) {
            $file = __DIR__ . '/lang/' . $locale . '.php';
            $data = is_file($file) ? require $file : [];
            self::$oziTextCache[$locale] = is_array($data) ? $data : [];
        }

        return self::$oziTextCache[$locale];
    }
}
