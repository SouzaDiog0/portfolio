# Diogo Souza — Portfolio

Site pessoal estático: HTML, CSS e JavaScript puro. Sem build, sem framework,
sem dependências para instalar — abra `index.html` num navegador ou publique
a pasta inteira em qualquer host estático.

## Estrutura

```
index.html                     — página única (PT/EN no mesmo HTML)
assets/
  css/style.css                 — todo o visual (tokens de design no topo do arquivo)
  js/i18n.js                    — dicionário de textos PT/EN
  js/github.js                  — busca dados reais da API do GitHub
  js/main.js                    — tema, idioma, menu mobile, scroll, widget do GitHub
  img/favicon.svg
  files/                        — currículo original em PDF e prévia em WebP
```

A versão anterior (React + Babel rodando direto no navegador) foi movida para
`_old-react-version/` como backup — nada foi apagado. Depois de conferir que
está tudo certo por aqui, pode apagar essa pasta com segurança.

Não há mais React, Babel nem CDN de runtime — a versão anterior compilava JSX
no navegador a cada carregamento, o que deixava o site lento (principalmente
no celular) e dependia de três scripts externos só para desenhar a página.
Agora o HTML já sai pronto do servidor; JavaScript só liga interatividade
(tema, idioma, menu, dados ao vivo do GitHub) por cima.

## Rodando localmente

Só abrir `index.html` no navegador já funciona. Se preferir um servidor local
(recomendado para testar como vai se comportar publicado):

```
npx serve .
# ou
python -m http.server 8000
```

## Como editar o conteúdo

Os atributos `data-i18n` e `data-i18n-attr` apontam para as chaves de `assets/js/i18n.js`.
Ao editar os textos, atualize os blocos pt e en e mantenha o conteúdo em português
de `index.html` em sincronia para o acesso sem JavaScript.

Os projetos em destaque são editados no HTML e no dicionário. Cada cartão deve
apontar para a página do projeto ou para seu repositório.

## Currículo e contato

- **Currículo**. O item de navegação “Currículo” leva à seção `#resume`. A seção
  exibe a prévia do documento original, com links para abrir ou baixar o PDF.
  Ao atualizar o currículo, substitua `assets/files/cv-diogo-souza.pdf` e
  `assets/files/cv-diogo-souza.webp` juntos. Atualize a prévia e suas dimensões
  no HTML para que ela corresponda ao documento.
- **Contato**. Edite o texto e o destino dos links `mailto:` e `tel:` na seção
  `#contact`. O botão de cópia usa o endereço do link de e-mail quando o
  navegador disponibiliza a área de transferência.

## Atividade no GitHub

O painel consulta a API pública do GitHub para buscar repositórios, estrelas
e pull requests públicos abertos. O calendário usa a API de contribuições
github-contributions-api.jogruber.de.

Cada consulta bem-sucedida fica em cache no `localStorage` por uma hora.
Uma fonte indisponível pode ser consultada novamente na próxima visita.
O painel identifica dados indisponíveis e preserva os valores carregados.

O perfil usado pela integração é configurado em `GITHUB_USERNAME` no arquivo
`assets/js/main.js`. Os links estáticos do perfil ficam em `index.html`.

## Tweaks rápidos de visual

Não tem mais painel de ajustes visual (era uma ferramenta do protótipo, não
funcionava fora dele). Os mesmos ajustes agora são variáveis CSS no topo de
`assets/css/style.css`:

```css
:root {
  --accent-h: 258;        /* matiz da cor de destaque, 0–360 */
  --accent-c: 0.15;       /* intensidade/saturação — mais baixo = mais discreto */
  --grain-opacity: 0.05;  /* intensidade do grão de fundo, 0–0.2 */
}
```

Identidade visual mudou em 2026-08-12: o azul/índigo discreto (`--accent-h: 258`)
substituiu o verde-neon original (`--accent-h: 165` com chroma fixo em 0.18),
e os brilhos (`box-shadow` glow) em botão, marca e status-dot foram removidos
— o pedido foi "menos cyberpunk, mais fino e profissional, sem perder o ar
tech". Os labels mono e a paleta escura continuam fazendo esse papel.
Também passei a usar de verdade a fonte Instrument Serif (já vinha sendo
carregada do Google Fonts mas nunca era aplicada) nas palavras em itálico de
destaque, no lugar do itálico sintético do Space Grotesk.

## Publicando

Qualquer host estático serve: GitHub Pages, Netlify, Vercel, Cloudflare
Pages. É só apontar para a raiz do projeto — `index.html` já está na raiz.
Depois de ter um domínio real, vale adicionar `og:image`, `og:url` e
`<link rel="canonical">` no `<head>` (deixei de fora porque exigem uma URL
real, que ainda não existe).
