<?php

namespace OziUI\Core\Tests;

use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\File;

/**
 * `ozi:check` / `ozi:upgrade` no idioma do app (2.12.1): locale do Laravel normalizado pela mesma
 * regra dos dicionários do JS (pt-* e es-*, qualquer outro → en), `--lang=` vence o locale, e os três
 * arquivos de mensagens têm as mesmas chaves.
 */
class OziCommandLanguageTest extends TestCase
{
    private string $views;
    private string $marker;

    protected function setUp(): void
    {
        parent::setUp();
        $this->views  = resource_path('views/ozi-lang-fixture');
        $this->marker = storage_path('app/ozi-ui.version');
        File::deleteDirectory($this->views);
        File::ensureDirectoryExists($this->views);
        file_put_contents($this->views . '/form.blade.php', "@oziScripts(['select'])\n<div data-ozi-select=\"uf\" data-ozi-select-multple=\"true\"></div>\n");
        @unlink($this->marker);
    }

    protected function tearDown(): void
    {
        File::deleteDirectory($this->views);
        @unlink($this->marker);
        parent::tearDown();
    }

    /** @return array{0:int,1:string} */
    private function check(array $opts = []): array
    {
        $exit = Artisan::call('ozi:check', ['--lint' => true] + $opts);
        return [$exit, Artisan::output()];
    }

    public function test_english_is_the_default_for_an_english_app(): void
    {
        $this->app->setLocale('en');
        [$exit, $out] = $this->check();

        $this->assertSame(1, $exit, $out);
        $this->assertStringContainsString('— Ecosystem check (v2)', $out);
        $this->assertStringContainsString("unknown attribute 'data-ozi-select-multple' — did you mean 'data-ozi-select-multiple'?", $out);
        $this->assertStringContainsString('✔ Installation OK', $out);
        $this->assertStringContainsString('--lint: 1 finding(s) in the views.', $out);
        $this->assertStringNotContainsString('atributo desconhecido', $out);
    }

    public function test_unsupported_locale_falls_back_to_english(): void
    {
        $this->app->setLocale('fr');
        [, $out] = $this->check();

        $this->assertStringContainsString('unknown attribute', $out);
    }

    public function test_portuguese_and_spanish_follow_the_app_locale(): void
    {
        $this->app->setLocale('pt_BR');
        [, $pt] = $this->check();
        $this->assertStringContainsString("atributo desconhecido 'data-ozi-select-multple' — você quis dizer 'data-ozi-select-multiple'?", $pt);
        $this->assertStringContainsString('--lint: 1 achado(s) nas views.', $pt);

        $this->app->setLocale('es_ES');
        [, $es] = $this->check();
        $this->assertStringContainsString("atributo desconocido 'data-ozi-select-multple' — ¿quiso decir 'data-ozi-select-multiple'?", $es);
        $this->assertStringContainsString('--lint: 1 hallazgo(s) en las vistas.', $es);
    }

    public function test_lang_option_wins_over_the_app_locale(): void
    {
        $this->app->setLocale('en');
        [, $out] = $this->check(['--lang' => 'pt-BR']);

        $this->assertStringContainsString('atributo desconhecido', $out);
    }

    public function test_upgrade_speaks_the_same_language_down_to_the_lint(): void
    {
        $this->app->setLocale('es');
        $exit = Artisan::call('ozi:upgrade');
        $out  = Artisan::output();

        $this->assertSame(1, $exit, $out);
        $this->assertStringContainsString('— Actualización', $out);
        $this->assertStringContainsString('Versión instalada:', $out);
        $this->assertStringContainsString('atributo desconocido', $out, 'o ozi:check chamado no fim segue o idioma');
    }

    public function test_the_three_message_files_have_the_same_keys(): void
    {
        $dir  = __DIR__ . '/../src/Commands/lang';
        $base = array_keys(require $dir . '/en.php');
        sort($base);

        foreach (['pt-BR', 'es'] as $locale) {
            $keys = array_keys(require $dir . '/' . $locale . '.php');
            sort($keys);
            $this->assertSame($base, $keys, "lang/{$locale}.php com chaves diferentes do en.php");
        }
    }
}
