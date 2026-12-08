# Gabre DJ · Agenda (versão Vercel)

Site estático: HTML + supabase-js + Google Maps. Sem build.

## 1. Supabase
1. **SQL Editor** → cole o `schema.sql` e rode.
2. **Authentication → URL Configuration**
   - Site URL: a URL do Vercel (ex.: `https://gabre-dj.vercel.app`)
   - Redirect URLs: a mesma URL e `http://localhost:3000`
3. **Project Settings → API**: copie a *Project URL* e a *publishable key* (`sb_publishable_...`) para o `config.js`.
4. Depois de entrar pela primeira vez, desligue novos cadastros em **Authentication → Sign In / Providers → Allow new users to sign up**. Assim só você usa o app.

## 2. Google Maps
1. No Google Cloud Console, crie um projeto e ative o faturamento (a cota grátis mensal cobre o uso pessoal com folga).
2. Ative **Maps JavaScript API** e **Places API (New)**.
3. **Credenciais → Criar chave de API**. Em restrições:
   - Aplicativo: *Sites (referenciadores HTTP)* → `https://gabre-dj.vercel.app/*` e `http://localhost:3000/*`
   - APIs: só as duas acima.
4. Cole a chave em `googleMapsKey` no `config.js`. Sem chave, o app funciona sem mapa.

## 3. Testar e publicar
```bash
npx serve -l 3000 .        # testar local em http://localhost:3000
npx vercel --prod          # publicar (na primeira vez ele pergunta o projeto)
```

## 4. Trazer seus dados da versão do Claude
No app antigo: **Kit → Copiar backup**. No novo, depois de entrar: **Kit → Restaurar de um backup** → cole → Importar.

## Arquivos
- `index.html`: o app inteiro
- `config.js`: URLs e chaves públicas
- `schema.sql`: tabela `items` com RLS (cada usuário só vê os próprios dados) e realtime
- `manifest.webmanifest` e `icon-*.png`: para instalar no celular ("Adicionar à tela inicial")
