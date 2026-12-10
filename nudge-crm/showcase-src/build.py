# Usage: python3 nudge-crm/showcase-src/build.py
# Builds nudge-showcase.html = showcase head + gallery CSS (OFF+BRAND layout + motion layer) + page markup + CRM engine JS + showcase JS.
# The CRM engine (modules, services, views) is taken verbatim from nudge-crm.html so both pages share one
# implementation; the showcase replaces only the CRM's stylesheet with its own design system.
import pathlib
here=pathlib.Path(__file__).resolve().parent
src=(here.parent/'nudge-crm.html').read_text(encoding='utf8')
js=src[src.index('<script>')+8:src.rindex('</script>')]
css=(here/'app.css').read_text(encoding='utf8'); body=(here/'body.html').read_text(encoding='utf8'); sx_js=(here/'showcase.js').read_text(encoding='utf8')
head='''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Nudge · Close deals straight from WhatsApp</title>
<meta name="description" content="Nudge is a WhatsApp-driven sales CRM and pipeline workspace. Try the live demo: type add, remind or won in chat and watch the pipeline update.">
<meta name="theme-color" content="#f8f7f3" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0e1110" media="(prefers-color-scheme: dark)">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Figtree:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>
'''
out=head+css+'</style>\n</head>\n'+body+'<script>'+js+sx_js+'</script>\n</body>\n</html>\n'
(here.parent/'nudge-showcase.html').write_text(out,encoding='utf8')
print(len(out))
