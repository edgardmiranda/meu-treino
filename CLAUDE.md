# Meu treino — notas para o Claude

App web instalável (PWA) publicado pelo GitHub Pages a partir da branch `main`, pasta raiz.
URL: https://edgardmiranda.github.io/meu-treino/
O dono (Edgard) pede mudanças pela conversa com o Claude. Ele não quer lições de programação neste projeto: foque no produto e explique as mudanças em linguagem simples, em português.

## Estrutura
- `index.html` — gerado por `fonte/build.py` (não editar à mão).
- `app.js` — toda a lógica: armazenamento (IndexedDB), telas Treino, Fichas, Exercícios, Bike, Evolução, ajustes/backup, service worker.
- `anim.js` — bonequinho animado: esqueleto 2D com cinemática inversa. Objeto `P` = padrões de movimento (poses-chave `k`, acessórios `props`, dicas `c`).
- `app.css` — estilos.
- `exercicios.json` — biblioteca, gerada de `fonte/exercicios.txt` por `fonte/gerar_exercicios.py`.
  Linha: `nome|nome em inglês|grupo|secundários|equipamento|c/i|k/s/r/m|padrão de animação|sinônimos[|MET:código]`.
  Registro: k = carga e repetições, r = só repetições, s = segundos, m = minutos (cardio).
  Cada exercício recebe `met` e `cod` (código do 2024 Adult Compendium of Physical Activities): pelo 10º campo, se houver, ou pelas regras de `met_regra` no gerador.
  O `id` é o slug do nome: **não renomeie exercícios existentes** (o histórico do usuário usa o id).
- `sw.js` — cache offline. `manifest.webmanifest` e ícones.
- `fonte/body.html` — marcação do corpo. `fonte/preview.html` — versão para prévia como Artifact no Claude.

## Como publicar uma mudança
1. Edite os arquivos. Se mudou `fonte/exercicios.txt`, rode `python3 fonte/gerar_exercicios.py`.
2. Rode `python3 fonte/build.py` (gera `index.html`, `fonte/preview.html` e carimba a versão em `app.js` e `sw.js`; a versão nova faz o app mostrar "Nova versão disponível").
3. Teste localmente: `python3 -m http.server` na raiz e Playwright com viewport de celular (390×844).
4. Commit e push para `main`. O GitHub Pages atualiza em ~1 min.
5. Opcional: republicar a prévia como Artifact a partir de `fonte/preview.html` com os arquivos `app.js`, `app.css`, `anim.js`, `exercicios.json`.

## Calorias (app.js, seções "calorias" e "ATIVIDADES")
- kcal/min = MET × peso × 0,0175 (1 MET = 3,5 mL O2/kg/min; 5 kcal por L de O2). "Calorias ativas" = total − metabolismo de repouso no mesmo tempo.
- Metabolismo de repouso: Cunningham (500 + 22 × massa magra) com % de gordura; senão Mifflin-St Jeor; senão 24 kcal/kg/dia.
- Musculação: tempo de cada exercício pelos horários (`at`) das séries; se incoerente, ≈40 s por série + descanso da ficha. Esforço vigoroso troca 02054/02052 por 6,0 MET (02050).
- Atividades (`ATIV`): MET por intensidade, velocidade (`VEL`) ou potência (`WAT`), todos do Compêndio 2024.

## Dados do usuário
Ficam só no aparelho (IndexedDB `meu-treino`: `sessoes`, `bike`, `fichas`, `custom`, `meta`). Nunca dependem do repositório.
O store `bike` guarda todas as atividades: `{id, date, at: chaveDeATIV, min, km?, w?, int, obs?}`; registros antigos têm `tipo` (Ergométrica/Rua/Trilha) em vez de `at`.
`meta.perfil = {sexo, alt, nasc}` e `meta.medidas = [{date, kg, bf?}]`. Sessões podem ter `dur` (minutos corrigidos) e `esf: 'vig'`.
Mudanças de formato precisam continuar lendo os dados antigos.
Sessão: `{id: data_ficha_treino, date, ficha, treino, ex: {uidDoItem: {x: idExercicio, sets: [{kg, r, s, ok}]}}}`. O histórico é por id de exercício, então continua entre fichas.

## Formato de ficha para colar no app (Fichas → Colar ficha em texto)
```json
{"app":"meu-treino","tipo":"ficha","nome":"Nome da ficha","notas":["diretriz 1"],
 "treinos":[{"k":"A","dia":1,"foco":"Peito e tríceps","itens":[
   {"ex":"supino-reto-com-halteres","s":4,"min":10,"max":12,"d":90,"o":"observação"},
   {"ex":"remada-curvada-com-halteres","alt":["remada-baixa-com-triangulo"],"s":4,"min":10,"max":12,"d":90},
   {"ex":"prancha-isometrica","s":3,"min":30,"max":45,"d":60,"reg":"seg"},
   {"nome":"Exercício fora da biblioteca","grupo":"Glúteos","eq":"Máquina","s":3,"min":12,"max":15,"d":60}
 ]}]}
```
`dia`: 0 = domingo … 6 = sábado. `d`: descanso em segundos (0 = sem descanso). `reg`: `kg`, `rep`, `seg` ou `min` (cardio). `bi`: 1 para bi-set.
Use ids de `exercicios.json`; nomes desconhecidos viram exercícios personalizados.
