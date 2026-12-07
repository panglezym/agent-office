"""Build one offline HTML page from local sources with no third-party dependencies."""
from pathlib import Path
import json

ROOT=Path(__file__).resolve().parents[1]
def render():
    web=ROOT/'web'
    read=lambda name:(web/name).read_text(encoding='utf-8')
    data=json.dumps(json.loads((ROOT/'examples/brief.json').read_text())).replace('<',r'\u003c')
    return read('template.html').replace('<!--SAMPLE-->','<script type="application/json" id="sampleData">'+data+'</script>').replace('<!--STYLE-->','<style>'+read('base.css')+read('style.css')+'</style>').replace('<!--SCRIPT-->', '<script>'+read('engine.js')+'</script><script>'+read('common.js')+read('app.js')+'</script>')
if __name__=='__main__':
    (ROOT/'docs').mkdir(exist_ok=True)
    (ROOT/'docs/index.html').write_text(render(),encoding='utf-8')
