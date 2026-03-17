# Configuração do Banco de Dados Supabase

Para que a plataforma funcione corretamente, você precisa executar o seguinte SQL no seu editor SQL do Supabase:

```sql
-- 1. Criar a tabela de performance dos colaboradores
CREATE TABLE employee_performance (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  employee_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  month_date DATE NOT NULL,
  consultations_count INTEGER DEFAULT 0,
  prev_month_consultations INTEGER DEFAULT 0,
  weekly_revenue_met BOOLEAN DEFAULT FALSE,
  surgery_scheduled BOOLEAN DEFAULT FALSE,
  google_reviews_count INTEGER DEFAULT 0,
  fixed_salary NUMERIC DEFAULT 2500,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  UNIQUE(employee_id, month_date)
);

-- 2. Habilitar Row Level Security (RLS)
ALTER TABLE employee_performance ENABLE ROW LEVEL SECURITY;

-- 3. Criar políticas de acesso
-- Permite que os usuários vejam apenas seus próprios dados
CREATE POLICY "Users can view their own performance"
  ON employee_performance FOR SELECT
  USING (auth.uid() = employee_id);

-- Permite que os usuários insiram seus próprios dados
CREATE POLICY "Users can insert their own performance"
  ON employee_performance FOR INSERT
  WITH CHECK (auth.uid() = employee_id);

-- Permite que os usuários atualizem seus próprios dados
CREATE POLICY "Users can update their own performance"
  ON employee_performance FOR UPDATE
  USING (auth.uid() = employee_id);

-- Permite que administradores vejam e editem tudo
-- (Nota: você precisa definir o metadado 'role' como 'admin' no auth.users)
CREATE POLICY "Admins can manage all performance"
  ON employee_performance FOR ALL
  USING (
    (auth.jwt() -> 'user_metadata' ->> 'role') = 'admin'
  );

-- 4. Inserir dados de exemplo (opcional)
-- Substitua 'SEU_USER_ID' pelo ID do usuário criado no Auth
-- INSERT INTO employee_performance 
-- (employee_id, month_date, consultations_count, prev_month_consultations, weekly_revenue_met, surgery_scheduled, google_reviews_count)
-- VALUES 
-- ('SEU_USER_ID', '2024-03-01', 45, 38, true, true, 52),
-- ('SEU_USER_ID', '2024-02-01', 38, 42, false, true, 48);
```

## Como automatizar o login
Para facilitar o acesso, você pode criar um usuário no painel **Authentication > Users** do Supabase e usar essas credenciais na tela de login.

## Deploy no Vercel
1. Suba o código para o GitHub.
2. No Vercel, importe o projeto.
3. Adicione as variáveis de ambiente:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
