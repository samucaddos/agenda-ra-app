# Agenda RA Dourados — aplicativo instalável (Android e iPhone)

Endereço do app: https://agendaccbradourados.com.br/ (o antigo https://samucaddos.github.io/agenda-ra-app/ redireciona para ele)

## Por que hoje não instala bem
A agenda é um app web do Google Apps Script (endereço script.google.com/.../exec).
O Google não deixa esse endereço ter manifesto, ícone nem service worker, então:
- no Android o Chrome só cria um atalho genérico (sem "Instalar app");
- no iPhone o "Adicionar à Tela de Início" fica com ícone genérico e barra do Safari/Google;
- o app Android atual (AgendaRA.apk) precisa liberar "fontes desconhecidas" e não existe para iPhone.

## O que esta pasta resolve
É a "casca" do aplicativo: uma página pequena, hospedada fora do Google, que abre a mesma
agenda em tela cheia e tem tudo que Android e iPhone exigem para instalar:
- `manifest.webmanifest` (nome "Agenda RA", cores, ícones normais e adaptáveis);
- `sw.js` (service worker: deixa instalável e mostra "Sem conexão" quando falta internet);
- ícones 192/512, ícones adaptáveis (maskable) e `apple-touch-icon` 180 do iPhone;
- marcas do iPhone (abre sem a barra do Safari, título "Agenda RA");
- botão "Instalar" automático no Android e passo a passo no iPhone (some depois de instalado);
- links com parâmetros continuam funcionando: `.../?l=...`, `?chamado=...`, `?presenca=1`.
A agenda continua vindo ao vivo do Google; nada das reuniões fica guardado no celular.

## Publicar (só depois do sim)
1. Hospedar esta pasta num endereço https (GitHub Pages, ou o domínio agendaccbradourados.com.br).
2. Opcional, no Apps Script: aplicar a mudança de Code.gs, Conta.html e Celular.html (guardada na pasta do projeto, não neste repositório),
   criar a propriedade do script `URL_APP_INSTALAVEL` com o endereço do passo 1 e publicar nova versão.
   Isso mostra "Instalar como aplicativo" dentro do botão "No meu celular" e faz o "Sair" voltar para o app.
   Sem esse passo a casca funciona igual.

## Instalar no celular
- Android (Chrome): abrir o endereço do app, tocar em **Instalar** no aviso
  (ou Menu ⋮ > **Instalar app**).
- iPhone (Safari): abrir o endereço do app, tocar em **Compartilhar** (quadrado com seta)
  > **Adicionar à Tela de Início** > **Adicionar**.
Quem já usava login na agenda entra uma vez de novo dentro do app.

## Lembretes das reuniões
O app mostra um sino (canto de baixo) quando a agenda do Google está com os lembretes ligados.
A pessoa escolhe as reuniões e quando quer ser avisada; o aviso chega como notificação do próprio
celular (Web Push), com o som configurado no aparelho. No iPhone, só com o app instalado pela
Tela de Início (iOS 16.4+). Prévia do painel: `?demo_lembretes=1`.
