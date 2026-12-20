# Eclipse de Celestria para Android

Esta branch entrega uma campanha de oito arenas em 3D. O jogo roda em WebGL 2 com Web Audio e recursos locais. O aplicativo Java usa a WebView do sistema em modo imersivo, sem permissão de internet. A pasta godot/ contém a experiência anterior em separado.

## Instalação de teste

Baixe o artefato Eclipse-de-Celestria-Android do fluxo Celestria offline Android, extraia o APK e instale em um telefone com Android 7 ou superior, OpenGL ES 3 e WebView atualizada. O identificador é com.painelrpg.eclipse. A assinatura de teste muda a cada execução sem uma chave permanente. Pacotes com chaves diferentes não se atualizam entre si. Desinstalar apaga o progresso local.

## Como jogar

Toque em Começar e entre em Barok. Use o analógico para andar. Arraste a tela para girar a câmera. A mira trava no inimigo e pode ser solta. A barra verde indica vigor, a azul indica foco. Ataques, defesa e rolamentos gastam vigor. Combine três cortes, abra a guarda com golpes fortes ou apare o golpe tocando em Defesa no último instante. Explosões exigem distância ou uma esquiva no tempo certo.

A chama da Graça restaura vida, foco e frascos. Gastar fragmentos nela aumenta atributos. Os encontros reiniciam ao descansar, viajar, evoluir ou retomar pelo lobby. Se morrer, procure a luz azul antes da próxima queda. Os cristais dourados guardam memórias e uma recompensa única por região.

Em Configurações → Editar HUD, mova os botões, ajuste tamanho e opacidade e toque em Salvar. Personalizar personagem permite trocar campeão, elmo e manto, preservando os níveis. A música começa no primeiro toque.

## Desenvolvimento

A partir da raiz do projeto, rode `node --test tests/*.mjs` com Node.js 24. Para testar pela web, sirva a raiz com `python3 -m http.server 8000`. Use WASD, J, K, espaço, G, L, F, Q, E e Esc para mover, cortar, usar ataque forte, rolar, defender, lançar magia, curar, fixar mira, descansar e pausar.

Para compilar em Linux, configure ANDROID_HOME com plataforma 35 e build-tools 35.0.0, JDK 21, Inkscape, OpenSSL e zip. Execute `bash android/build.sh`. O script gera build/Eclipse-de-Celestria.apk, verifica assinatura e alinhamento e imprime SHA-256. Para manter a assinatura entre versões, defina CELESTRIA_KEYSTORE com o caminho de um keystore privado com alias celestria e CELESTRIA_PASS com a senha no ambiente local seguro. Nunca inclua a chave no repositório.

## Conteúdo

Os atributos dos quatro campeões, as respectivas escolas, os nomes das oito regiões e o Cavaleiro do Eclipse vêm de src/lore. Os demais guardiões, diálogos dos ecos e paisagens são expansões originais desta versão. Os mapas compartilham uma base circular de combate e têm marcos, iluminação e padrões de chefe próprios.
