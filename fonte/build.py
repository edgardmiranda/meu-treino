"""Monta index.html (site) e preview.html (prévia no Claude) e carimba a versão.
Uso: python3 fonte/build.py   (rodar na raiz do repositório)"""
import os, re, datetime
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
v = datetime.datetime.now().strftime('%Y.%m.%d-%H%M')
body = open(os.path.join(R, 'fonte', 'body.html'), encoding='utf8').read()
fonts = '<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700;800&family=Barlow:wght@400;500;600;700&display=swap" rel="stylesheet">'
site = f'''<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Meu treino</title>
<meta name="description" content="Fichas, registro de séries, cronômetro de descanso, bike e evolução.">
<meta name="theme-color" content="#d62828">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icon-192.png">
<link rel="apple-touch-icon" href="icon-192.png">
{fonts}
<link rel="stylesheet" href="app.css?v={v}">
</head>
<body>
{body}
<script src="anim.js?v={v}"></script>
<script src="app.js?v={v}"></script>
</body>
</html>
'''
open(os.path.join(R, 'index.html'), 'w', encoding='utf8').write(site)
prev = f'''<title>Meu treino</title>
<meta name="claude:search" content="App de academia para celular com fichas de treino editáveis, registro de carga e repetições, cronômetro de descanso, biblioteca de exercícios com bonequinho animado mostrando a execução, registro de bicicleta e gráficos de evolução. Parecido com um caderno de treino ou app de musculação.">
<meta name="claude:viewport-fit-sides" content="cover">
{fonts}
<link rel="stylesheet" href="app.css">
{body}
<script src="anim.js"></script>
<script src="app.js"></script>
'''
open(os.path.join(R, 'fonte', 'preview.html'), 'w', encoding='utf8').write(prev)
for fn, pat in (('app.js', r"const APP_VERSION = '[^']*';"), ('sw.js', r"const V = '[^']*';")):
    p = os.path.join(R, fn); s = open(p, encoding='utf8').read()
    s = re.sub(pat, pat.split('=')[0].replace('\\', '') + f"= '{v}';", s, count=1)
    open(p, 'w', encoding='utf8').write(s)
print('versão', v)
