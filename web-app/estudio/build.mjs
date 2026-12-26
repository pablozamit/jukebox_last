import { rolldown } from 'rolldown'
import { readFile,writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
const file = name => fileURLToPath(new URL(name,import.meta.url))
const music = process.argv.includes('--music')
const bundle = await rolldown({input:file(music?'./music.js':'./scene.js')})
const {output:[{code}]} = await bundle.generate({format:'iife',minify:true})
let html = await readFile(file('./frame.html'),'utf8')
const touchCSS = await readFile(file('./touchSelection.css'),'utf8')
html=html.replace('</style>',touchCSS+'</style>')
if(music){
  const mark=(await readFile(file('../src/tv-skull.svg'))).toString('base64')
  html=html.replace('<!-- bundle -->','<img hidden id="poster-mark" alt="" src="data:image/svg+xml;base64,'+mark+'"><!-- bundle -->')
  const css = await readFile(file('./music.css'),'utf8') + await readFile(file('./explore.css'),'utf8') + await readFile(file('./meet.css'),'utf8')
  html=html.replace('</style>',css+'</style>')
    .replace('Recorrido 3D','Jukebox 3D')
    .replace('RECORRIDO 3D','JUKEBOX · DEMO LOCAL')
    .replace('<body>','<body class="active">')
    .replace('Ir a una zona','Zonas y música')
    .replace('<button>Billar</button>','<button>Billar</button><button id="return" aria-label="Jukebox · Buscar canción" aria-controls="station">Jukebox</button>')
    .replace('Los botones inferiores te llevan a cada zona.', 'Toca Jukebox para buscar y proponer canciones desde cualquier zona. La X borra la búsqueda y la flecha te lleva atrás.')
    .replace('<!-- bundle -->','<section id="station" aria-label="Jukebox"></section><!-- bundle -->')
}
const license = await readFile(file('../node_modules/three/LICENSE'),'utf8')
await writeFile(file(music?'./Jukebox-3D.html':'./La-Catrina.html'),html.replace('<!-- bundle -->',()=> `<script>/*\n${license}\n*/\n${code.replace(/<\/script/gi,'<\\/script')}</script>`))
await bundle.close()
