# RatingButtons

Os quatro botões de autoavaliação depois de ver a resposta: Errei, Difícil, Acertei e Fácil; escolher um registra a resposta e avança para o próximo card.

## Markup

```html
<div class="sn-rate" role="group" aria-label="Como você foi?">
  <button class="sn-rate__btn sn-rate__btn--again"><i data-lucide="x"></i> Errei <span class="sn-kbd">1</span></button>
  <button class="sn-rate__btn sn-rate__btn--hard"><i data-lucide="minus"></i> Difícil <span class="sn-kbd">2</span></button>
  <button class="sn-rate__btn sn-rate__btn--good"><i data-lucide="check"></i> Acertei <span class="sn-kbd">3</span></button>
  <button class="sn-rate__btn sn-rate__btn--easy"><i data-lucide="check-check"></i> Fácil <span class="sn-kbd">4</span></button>
</div>
```

## Cores e significado

| Botão | Nota (API / FSRS) | Fundo | Texto | Marca (gráficos) | Ícone |
| --- | --- | --- | --- | --- | --- |
| Errei | `AGAIN` | `again-soft` | `on-again-soft` | `again` | `x` |
| Difícil | `HARD` | `hard-soft` | `on-hard-soft` | `hard` | `minus` |
| Acertei | `GOOD` | `good-soft` | `on-good-soft` | `good` | `check` |
| Fácil | `EASY` | `easy-soft` | `on-easy-soft` | `easy` | `check-check` |

Essas oito cores só existem no estudo e no resumo da sessão. Não use para status de outras coisas.

O que cada um quer dizer: Errei, não lembrou (inclusive "quase"); Difícil, lembrou com muito esforço; Acertei, lembrou normalmente (o caso mais comum); Fácil, lembrou na hora, sem esforço.

## Regras

- Sempre na ordem Errei, Difícil, Acertei, Fácil, da esquerda para a direita, com palavra e ícone: a cor nunca é a única pista.
- Ficam no lugar do "Mostrar resposta" e só aparecem com o card virado.
- Atalhos 1, 2, 3, 4 no teclado; o selo `sn-kbd` some em telas de toque.
- Altura de 56px, ocupando a largura em quatro colunas iguais, inclusive no celular (no celular, ícone em cima da palavra).
- Opcional: uma segunda linha pequena com o próximo intervalo ("1 min", "10 min", "4 dias").
