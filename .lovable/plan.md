# Plano de melhorias do Portal Nova Essenvia

## Objetivo
Aplicar as melhorias da revisão, priorizando proteção dos dados, gravação confiável e funcionamento real dos recursos. Preservar a identidade atual, o português do Brasil, os históricos e a conexão com o banco externo do projeto.

## 1. Preparação e segurança
- Confirmar o banco utilizado pelo portal e separar seus resultados dos alertas do banco antigo avaliado pelo scanner.
- Habilitar, com ação do proprietário, as permissões necessárias de consultas e alterações. Não contornar permissões bloqueadas nem reconectar o portal ao banco antigo.
- Fazer backup dos dados afetados antes de alterações no banco e registrar como restaurá-los.
- Corrigir o achado selecionado de eventos de análise: preservar eventos de visitantes, impedir atribuição a outras contas e validar o conteúdo enviado. Manter a leitura administrativa protegida.
- Incorporar os resultados da análise profunda iniciada na revisão. Outros achados serão avaliados separadamente; não serão ignorados ou corrigidos automaticamente fora do escopo aprovado.
- Revisar os avisos das dependências, verificar quais afetam o portal e atualizar as versões necessárias sem introduzir alterações incompatíveis não testadas.

**Conclusão:** eventos válidos continuam funcionando; eventos inválidos ou atribuídos a outra pessoa são rejeitados; o alerta só é marcado como corrigido após aplicação e verificação no banco correspondente.

## 2. Preservação e confirmação dos dados
- Impedir que uma falha de carregamento salve configurações padrão ou uma rotina vazia sobre os dados existentes.
- Separar os estados de carregamento, alteração, salvamento e erro; salvar somente alterações efetivamente feitas pelo usuário.
- Mostrar confirmação apenas após a gravação das práticas e atividades. Em caso de falha, reverter a marcação ou mantê-la claramente pendente, com opção de tentar novamente.
- Evitar respostas fora de ordem ao editar rapidamente e não transportar alterações entre contas ou dias.
- Preservar formulários diários por data local, gratidão independente de manhã/noite e biblioteca de leitura com histórico.
- Ajustar a verificação do dia atual para não tentar excluir ou gravar registros pelo navegador quando essa responsabilidade pertence à rotina do servidor.

**Conclusão:** falhas de conexão não apagam dados, não produzem falsas confirmações e permitem recuperação; ao recarregar, os registros confirmados permanecem.

## 3. Administração e controle de acesso
- Conferir a estrutura necessária para usuários, planos, módulos, permissões e registros de ações no banco externo.
- Definir uma regra única para bloqueio de conta e acesso aos módulos, considerando as configurações já existentes.
- Aplicar a autorização no servidor e nas regras de acesso aos dados; o menu apenas refletirá essas decisões.
- Validar valores enviados pelo painel administrativo e apresentar erros compreensíveis sem expor detalhes internos.
- Garantir que alterações administrativas sejam confirmadas e registradas corretamente.

**Conclusão:** visitantes, usuários comuns, contas bloqueadas e administradores acessam somente o que lhes é permitido; mudar um plano ou bloqueio tem efeito verificável.

## 4. Histórico e tendências
- Atualizar calendário, sequências, histórico e painel semanal após cada gravação confirmada, inclusive gratidão e práticas da rotina.
- Atualizar os indicadores na mudança do dia local e ao retornar ao aplicativo, sem depender de recarregamento manual.
- Manter consistência entre os números do dia, da semana e dos detalhes, sem duplicar conclusões.
- Preservar a análise por IA sob demanda, o reaproveitamento dos resumos válidos e o envio exclusivo de números agregados.
- Validar a navegação entre semanas e as exportações CSV/PDF, incluindo acentuação, textos longos e períodos sem registros.

**Conclusão:** concluir ou desmarcar uma prática atualiza os indicadores correspondentes; dados e exportações concordam com os registros salvos.

## 5. Lembretes, soneca e saída da conta
- Confirmar a configuração efetivamente publicada de notificações e sua execução no banco externo; não presumir entrega a partir do código.
- Registrar a soneca como processada somente após envio confirmado, mantendo a possibilidade de recuperação em caso de falha.
- Evitar envio duplicado em execuções concorrentes e coordenar lembretes locais com notificações do servidor.
- Limpar os avisos locais ao sair ou trocar de conta e revisar o vínculo dos dispositivos com cada usuário.
- Verificar horários, dias habilitados, janela de sono, permissão do navegador e comportamento em segundo plano.
- Não alterar frequência de agendamentos ou horários definidos sem aprovação específica.

**Conclusão:** avisos respeitam as configurações, falhas não consomem a soneca indevidamente e a conta anterior não mantém avisos locais após a saída.

## 6. Cursos, comunidade, conteúdo e privacidade
- Fazer o formulário da comunidade salvar a inscrição e confirmar somente após sucesso; impedir duplicatas e substituir o contador fictício por informação verificável ou removê-lo.
- Dar destino real ao botão “Começar” dos cursos, com apresentação e conteúdo do curso quando houver material disponível. Não construir uma plataforma completa de ensino nesta etapa.
- Substituir o vídeo de demonstração pelo material aprovado; retirar a apresentação em vídeo enquanto não houver conteúdo real.
- Remover afirmações fixas de vagas e participantes sem fonte verificável. Exibir quantidades somente quando houver dados e regras definidos.
- Retirar o e-mail dos eventos de análise quando desnecessário, mantendo-o apenas no cadastro que precisa desse contato.
- Revisar os pontos de coleta e acrescentar informações e escolhas de privacidade adequadas ao uso real, com texto aprovado pelo responsável.
- Conferir todos esses ajustes no celular, incluindo títulos, botões, formulários, janelas e elementos flutuantes.

**Conclusão:** nenhuma inscrição é confirmada sem gravação, nenhum botão promete uma ação inexistente e os números e materiais apresentados são reais.

## Validação e entrega
Cada etapa será entregue e verificada antes da seguinte, com atualização da lista de tarefas e alterações salvas separadamente.

- Manter os 24 testes atuais e acrescentar testes relevantes para gravação com falha, virada do dia, autorização, atualização dos indicadores e soneca.
- Executar os fluxos autenticados com contas de teste e dados identificáveis, removendo somente os registros criados pelos testes.
- Confirmar a leitura dos dados pela interface depois de salvar e recarregar; dados simulados servirão apenas para testes de apresentação.
- Verificar telas em 320, 393, 550, 768 e 1440 px, sem cortes ou sobreposições.
- Testar recuperação de senha e notificações com entrega real quando houver os recursos necessários.
- Executar uma nova verificação de segurança e de dependências após as correções; isso não substitui testes avançados de segurança.
- Não considerar uma etapa concluída quando depender de permissões, conteúdo ou entrega externa ainda não verificados. Informar cada bloqueio claramente.

## Dependências do proprietário
- Permissões para consultar e alterar o banco avaliado, além de acesso autorizado ao banco externo utilizado pelo portal.
- Material real dos cursos e vídeo de apresentação.
- Confirmação das regras de planos, exceções de acesso e disponibilidade de vagas, onde não estiverem definidas.
- Aprovação das informações de privacidade e acesso a um dispositivo/caixa de e-mail para os testes de entrega.

Os trabalhos independentes dessas respostas poderão avançar; conteúdo e decisões difíceis de desfazer aguardarão confirmação.

## Detalhes técnicos
- Manter React/Vite e o cliente externo atual; não editar os arquivos de integração gerados automaticamente.
- Centralizar invalidação e recarga de dados após mutações, com tratamento de erro e prevenção de gravações após carregamento malsucedido.
- Aplicar alterações de esquema e RLS pelo fluxo autorizado do banco correto, de forma incremental e sem eliminar registros existentes.
- Usar autorização validada no servidor para planos, módulos e ações administrativas, sem confiar em armazenamento do navegador ou metadados editáveis.
- Manter idempotência e estado de entrega nos lembretes; distinguir confirmação do provedor de recebimento no dispositivo.
- Não trocar o modelo de IA, reduzir retenção, desativar serviços ou prometer economia de custos sem diagnóstico e aprovação específicos.