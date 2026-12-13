# Medições de Lighthouse

## Condições

- Data: 2026-12-12, site em produção (https://sete-portas.vercel.app).
- Lighthouse 13.8.0 via `npx`, Google Chrome estável em modo headless, Windows 11.
- Uma execução por página (há variação de alguns pontos entre execuções).
- **Celular** = perfil padrão do Lighthouse (rede e CPU simuladas). O Lighthouse avisou que esta máquina tem CPU mais lenta do que ele espera, o que **piora** as notas de celular.
- **Desktop** = `--preset=desktop`.
- No headless deste teste o Chrome tinha GPU, então o 3D estava disponível. Depois da otimização ele só carrega após interação, e o Lighthouse não interage.

## Resultados

| Página | Perfil | Desempenho (antes → depois) | Acessibilidade | Boas práticas | SEO | LCP | TBT | CLS |
|---|---|---|---|---|---|---|---|---|
| `/` | celular | 63 → **76** | 96 → **100** | 100 | 100 | 1,2 s | 5.240 → 1.110 ms | 0 |
| `/` | desktop | 69 → **89** | 96 → **100** | 100 | 100 | 0,4 s | 900 → 280 ms | 0 |
| `/aventuras/nevoeiro` | celular | 68 → **77** | 96 → **100** | 100 | 100 | 1,6 s | 3.790 → 1.090 ms | 0 |
| `/aventuras/nevoeiro` | desktop | 68 → **86** | 96 → **100** | 100 | 100 | 0,3 s | 1.440 → 320 ms | 0 |

O que mudou está em [DECISIONS.md](DECISIONS.md) (D19).

## O que ainda limita

- **TBT no celular (~1,1 s):** quase todo é a avaliação do JavaScript do próprio React/Next (~70 KB gzip) com CPU simulada 4× mais lenta numa máquina já lenta. Próximos passos possíveis: reduzir componentes cliente na home (ex.: a vitrine do hero) e adiar `motion` onde não é necessário.
- **3D:** quando carrega (após interação), o pacote do three.js tem ~244 KB gzip. Trocar `@react-three/fiber` por three.js puro com importações seletivas reduziria esse peso.
- As páginas de jogo e resumo não foram medidas: dependem de uma partida salva no navegador.

## Como repetir

```bash
npx lighthouse@13.8.0 https://sete-portas.vercel.app/ --chrome-flags="--headless=new" --view
npx lighthouse@13.8.0 https://sete-portas.vercel.app/ --preset=desktop --chrome-flags="--headless=new" --view
```
