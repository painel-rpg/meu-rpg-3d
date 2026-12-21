# Roblox pelo celular

## Teste 01 • Portal

1. Abra [o código do portal](src/Portal.server.lua) e copie todo o conteúdo pelo botão de copiar ou pela opção Raw.
2. Abra o [Studio Lite](https://www.roblox.com/games/10959918411/Studio-Lite) no Roblox. Use um projeto de teste com piso plano e um SpawnLocation.
3. No Explorer, selecione Workspace e toque no +. Insira um **Script** de servidor. Apague o texto inicial e cole o código.
4. Salve e toque em Play. Procure o portal azul a 12 unidades do ponto inicial. Se não aparecer de frente, gire a câmera.
5. Atravesse o portal. O centro deve ficar verde para todos por três segundos e voltar ao azul. O portal só existe durante a execução.

Para atualizar pelo celular, substitua o conteúdo do mesmo Script e reinicie o teste. O Studio Lite não recebe automaticamente as alterações desta branch.

## Preparação para publicação pelo GitHub

O arquivo default.project.json descreve um lugar independente com piso, spawn e o mesmo script. Com Rojo 7, dentro da pasta roblox, o comando `rojo build default.project.json -o TestePortal.rbxl` gera o arquivo para um futuro fluxo de publicação.

A [API oficial de publicação](https://create.roblox.com/docs/pt-br/cloud/guides/usage-place-publishing) envia uma versão completa do lugar. Use apenas um lugar de teste separado para evitar substituir um mapa em uso. Nenhuma publicação está configurada. Nunca grave chaves no código.
