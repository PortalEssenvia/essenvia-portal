# Migrar tudo para o Supabase externo e desligar o Lovable Cloud

Destino: projeto Supabase externo `fpacetpfhudbimcrxcaa`.

## Ponto importante antes de começar
- Remover o Lovable Cloud **apaga de forma permanente** o banco, os arquivos, as contas de usuário e as funções deste projeto. Só faremos isso depois de confirmar que o Supabase externo está funcionando com todos os dados.
- A remoção é feita por você em **More → Database → Manage → Settings → Remove** (eu não consigo executar esse passo).
- Para eu gravar os dados no seu Supabase, você precisará adicionar como segredo a **string de conexão do banco** (Database → Connection string, com a senha) e a **URL + chave anon** do projeto externo. Vou pedir esses dados pelo cartão de segredos, sem que apareçam no chat.

## Etapas
1. **Exportar a estrutura**: gerar um único SQL com as 17 tabelas, enums, funções (`has_role`, streaks, perfis, sincronização de gratidão), gatilhos, permissões e regras de acesso por usuário.
2. **Exportar os dados**: todas as linhas das tabelas públicas, incluindo usuários (`auth.users` com as senhas criptografadas, para que todos continuem entrando com a mesma senha) e a função de admin.
3. **Arquivos**: recriar os 6 buckets no Supabase externo e copiar todos os arquivos (imagens do blog, avatares etc.), atualizando os links salvos no banco.
4. **Aplicar no Supabase externo**: rodar o SQL de estrutura + dados pela conexão fornecida e conferir contagens tabela por tabela.
5. **Funções e agendamentos**: preparar `send-push`, `snooze-reminder` e a rotina das 08:00 para o projeto externo, com os segredos do Firebase. A publicação das funções lá precisa ser feita pelo Supabase CLI (deixo os comandos prontos) ou por você no painel do Supabase.
6. **Apontar o app para o Supabase externo**: trocar a URL e a chave usadas pelo app e ajustar os endereços de login/recuperação de senha (www.novaessenvia.com.br).
7. **Testar**: login, cadastro, recuperação de senha, práticas, gratidão, histórico, admin e upload de imagem contra o banco externo.
8. **Desligar o Lovable Cloud**: com tudo validado, você remove o Cloud pelo caminho acima. Antes disso, entrego um backup completo (SQL + arquivos) em Files.

## Detalhes técnicos
- Dump via `pg_dump --schema=public` + `COPY` dos dados; `auth.users`/`auth.identities` copiados com `encrypted_password` preservado.
- Ordem: extensões → enums → tabelas → dados → funções/gatilhos → GRANTs → RLS/políticas → `cron.schedule`.
- `src/integrations/supabase/client.ts` e `.env` são gerados pelo Cloud; após a remoção, o client passa a ler `VITE_SUPABASE_URL`/`VITE_SUPABASE_PUBLISHABLE_KEY` do projeto externo (também configurados na Vercel).
- Limitação: enquanto o Cloud estiver ligado, o Lovable pode regenerar o client; por isso a troca definitiva acontece junto com a remoção.
