<?php

namespace OziUI\Core\Tests;

use Illuminate\Support\Facades\Blade;

/**
 * Guideline do Laravel Boost (2.12.1, N6): `resources/boost/guidelines/core.blade.php`.
 * O Boost renderiza o arquivo como Blade; sem o @verbatim, o @oziScripts do exemplo RODARIA
 * (a diretiva é registrada por este pacote) e o agente leria HTML de <script> em vez do exemplo.
 */
class BoostGuidelineTest extends TestCase
{
    private function path(): string
    {
        return __DIR__ . '/../resources/boost/guidelines/core.blade.php';
    }

    public function test_renders_as_blade_without_running_the_directives(): void
    {
        $out = Blade::render((string) file_get_contents($this->path()));

        $this->assertStringContainsString("@oziScripts(['select', 'livewire'])", $out);
        $this->assertStringContainsString('@json($states)', $out);
        $this->assertStringContainsString('{!! !!}', $out);
        $this->assertStringNotContainsString('<script src=', $out, 'a diretiva não pode ser executada');
    }

    public function test_every_attribute_it_teaches_exists(): void
    {
        $reg   = json_decode((string) file_get_contents(__DIR__ . '/../public/plugins/ozi-ui/core/ozi-attrs.json'), true);
        $known = array_flip($reg['known']);

        preg_match_all('/data-ozi-[a-z0-9-]+/', (string) file_get_contents($this->path()), $m);
        $names = array_unique($m[0]);
        $this->assertNotEmpty($names);

        foreach ($names as $name) {
            // prefixos citados como família ("data-ozi-*") e os que saíram são explicados no texto
            if (in_array($name, ['data-ozi-'], true)) continue;
            $this->assertArrayHasKey($name, $known, "a guideline ensina '{$name}', que não está no registro dos manifestos");
        }
    }
}
