import {names as seeds,bracket,games} from './poolBracket.mjs'
import skull from './tv-skull.svg'

// Dynamic text comes exclusively from the validated seed list.
export function draw(shadow, score, current, lastGame){
const matches=bracket(score)
const champion=matches[6].winner
const active=matches[games.indexOf(current)]
const live=active&&!active.winner&&active.players.every(Boolean)
const caption=champion?'CAMPEÓN  ·  '+champion:live?'EN JUEGO  ·  '+active.players.join('  vs  '):'3 rondas  ·  Una sola partida por ronda'
function summary(side){
 const {players,winner}=matches[4+side]
 const [a,b]=players
 const prefix='Semifinal '+(side+1)+'  ·  '
 if(winner)return prefix+winner+' pasa a la final'
 if(a&&b)return prefix+a+' contra '+b
 if(a||b){
   const [x,y]=matches[side*2+(a?1:0)].players
   return prefix+(a||b)+' contra el ganador de '+x+' y '+y
 }
 return prefix+(side?'Ganador de C contra ganador de D':'Ganador de A contra ganador de B')
}
shadow.innerHTML=`<style>svg{display:block;width:100%;height:100%}text{font-family:"Barlow Condensed"; font-weight:800;fill:#fff6e2}text.s{font-family:'Segoe UI',sans-serif;font-weight:700}text.gold{fill:#ffd484}text.green{fill:#8cf0c4}text.muted{fill:#bfdad0}text.ink{fill:#112520}.grain{mix-blend-mode:overlay;opacity:.33}</style>
<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080">
<defs>
<radialGradient id="felt" cx=".5" cy=".35" r=".69"><stop stop-color="#12604d"/><stop offset=".53" stop-color="#0b4439"/><stop offset="1" stop-color="#061b1b"/></radialGradient>
<linearGradient id="bevel" x2="0" y2="1"><stop stop-color="#6f4624"/><stop offset=".24" stop-color="#ffd784"/><stop offset=".37" stop-color="#906536"/><stop offset="1" stop-color="#44281e"/></linearGradient>
<linearGradient id="gold" x2=".28" y2="1"><stop stop-color="#fff5c3"/><stop offset=".42" stop-color="#e7ac4e"/><stop offset=".67" stop-color="#fff0b0"/><stop offset="1" stop-color="#c28436"/></linearGradient>
<linearGradient id="wood" x2="0" y2="1"><stop stop-color="#fff1b7"/><stop offset=".5" stop-color="#c79652"/><stop offset="1" stop-color="#92603e"/></linearGradient>
<linearGradient id="panel" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#13342f"/><stop offset="1" stop-color="#081b1d"/></linearGradient>
<linearGradient id="champ" x2="0" y2="1"><stop stop-color="#47331e"/><stop offset="1" stop-color="#221d17"/></linearGradient>
<radialGradient id="ebony" cx=".35" cy=".22" r=".8"><stop stop-color="#536266"/><stop offset=".25" stop-color="#18222a"/><stop offset=".6" stop-color="#070b10"/><stop offset=".85" stop-color="#020709"/><stop offset=".98" stop-color="#243937"/><stop offset="1" stop-color="#568071"/></radialGradient>
<radialGradient id="pearl" cx=".23" cy=".13" r="1"><stop stop-color="#fff"/><stop offset=".74" stop-color="#fff4dd"/><stop offset="1" stop-color="#dbcdb4"/></radialGradient>
<filter id="shade" x="-35%" y="-40%" width="170%" height="190%"><feDropShadow dx="0" dy="10" stdDeviation="10" flood-color="#020909" flood-opacity=".5"/></filter>
<filter id="noise"><feTurbulence type="fractalNoise" baseFrequency=".7" numOctaves="3" stitchTiles="stitch"/></filter>
<pattern id="tw" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M0 5L5 0" stroke="#bafdd5" opacity=".038"/></pattern>
<g id="cue"><path d="M-400 -8L400 -4V4L-400 8Z" fill="url(#wood)"/><path d="M-400 -8L-219 -7L-105 0L-219 7L-400 8Z" fill="#34191a"/><path d="M-316 -7V7M-310 -7V7M-215 -6V6" stroke="#ffda91" stroke-width="3"/><path d="M-405 0h8M386 0h14" stroke="#eee3c6" stroke-width="9"/><path d="M400 0h5" stroke="#729aad" stroke-width="8"/></g>
</defs>
<rect width="1920" height="1080" fill="#081717"/>
<rect y="206" width="1920" height="686" fill="url(#felt)"/>
<g id="rays"></g>
<rect y="206" width="1920" height="686" fill="url(#tw)"/>
<rect width="1920" height="1080" filter="url(#noise)" class="grain"/>
<path d="M0 211H1920M0 884H1920" stroke="#021214" stroke-width="12"/>
<rect y="205" width="1920" height="6" fill="url(#bevel)"/>
<rect y="882" width="1920" height="6" fill="url(#bevel)"/>
<image href="${skull}" x="68" y="58" width="83" height="96"/>
<text x="169" y="99" style="font:900 41px Georgia;letter-spacing:1px">LA CATRINA</text>
<text x="171" y="140" class="s gold" font-size="21" letter-spacing="8">VALENCIA</text>
<path d="M485 58V156 M1595 58V156" stroke="#c69e60" opacity=".48" stroke-width="2"/>
<g text-anchor="middle">
<text x="960" y="58" class="s gold" font-size="24" letter-spacing="6">★  ÚLTIMO DEL AÑO  ★</text>
<text x="960" y="163" font-size="110" letter-spacing=".5">TORNEO DE <tspan fill="#ffd081">BOLA 8</tspan></text>
<text x="1460" y="83" class="s muted" font-size="21" letter-spacing="2">HOY</text>
<text x="1460" y="154" font-size="78">20:00</text>
<text x="1720" y="83" class="s muted" font-size="21" letter-spacing="2">INSCRIPCIÓN</text>
<text x="1720" y="154" class="gold" font-size="78">1 €</text>
</g>
<g id="tree"></g>
<g transform="translate(960 372)" filter="url(#shade)">
<g opacity=".96"><use href="#cue" transform="rotate(-37) scale(.59 .82)"/><use href="#cue" transform="scale(-1 1) rotate(-37) scale(.59 .82)"/></g>
<g id="leaves"></g>
<circle r="111" fill="#0b1c1c" stroke="url(#gold)" stroke-width="3"/>
<circle r="102" fill="url(#ebony)"/>
<g transform="rotate(13) translate(0 -5)">
<circle r="54" fill="url(#pearl)"/>
<text text-anchor="middle" y="36" style="font:900 101px Arial;fill:#101416">8</text></g>
<path d="M-88 -34 Q-69 -94 -9 -95 Q-1 -94 -9 -89 Q-57 -77 -77 -30 Q-85 -19 -88 -34" fill="white" opacity=".69"/>
<path d="M65 -63 Q92 -44 95 -8 Q89 -40 65 -52Z" fill="#e1fff2" opacity=".54"/>
<ellipse cx="-58" cy="-64" rx="17" ry="6" transform="rotate(-34 -58 -64)" fill="#fff" opacity=".79"/>
</g>
<g id="final"></g>
<g text-anchor="middle">
<text id="result-caption" x="960" y="841" font-size="${champion || live ? 44 : 29}" class="s ${champion ? 'gold' : live ? 'green' : 'muted'}" letter-spacing="1">${caption}</text>
</g>
<g transform="translate(70 925)">
<rect width="310" height="100" rx="12" fill="#ffd081"/>
<text x="155" y="66" text-anchor="middle" class="ink" font-size="46">8 JUGADORES</text>
<text x="354" y="37" font-size="34" class="s">${summary(0)}</text>
<text x="354" y="82" font-size="34" class="s">${summary(1)}</text>
<path d="M1445 0V97" stroke="#c69e60" stroke-width="2" opacity=".6"/>
<text x="1630" y="39" text-anchor="middle" font-size="36" class="gold">2.º TORNEO</text>
<text x="1630" y="81" text-anchor="middle" font-size="29" class="s">Por decidir</text>
</g>
</svg>
`
const put=(id,s)=>shadow.getElementById(id).insertAdjacentHTML('beforeend',s)
const tree=s=>put('tree',s)
for(let i=0;i<60;i++){
 const a=i*Math.PI/30,b=a+.047
 let x=960+Math.cos(a)*420,y=375+Math.sin(a)*152
 put('rays','<path d="M960 375L'+x+' '+y+' L'+(960+Math.cos(b)*420)+' '+(375+Math.sin(b)*152)+'Z" fill="#fff3ac" opacity=".035"/>')
}
for(let sign of [-1,1]){
 let s='<g transform="scale('+sign+' 1)" fill="url(#gold)"><path d="M69 94Q153 80 149 -44" stroke="#e9b05c" fill="none" stroke-width="3"/>'
 for(let i=0;i<9;i++){
 const p=i/9,x=69+168*p-88*p*p,y=94-28*p-110*p*p
 s+='<g transform="translate('+x+' '+y+') rotate('+(-12-i*10)+')"><path d="M0 0 Q11 -24 28 -21 Q20 -4 0 0 M3 0 Q21 15 39 5 Q16 -5 3 0"/></g>'
 }
 put('leaves',s+'</g>')
}
const faces=matches.slice(0,4).map(game=>game.players)
function label(x,y,t,col='muted',sz=30){
 return '<text x="'+x+'" y="'+y+'" text-anchor="middle" font-size="'+sz+'" class="'+col+'" letter-spacing="3">'+t+'</text>'
}
function pair(x,y,w,rows,kind,winner,index){
 const fin=kind==='final',semi=kind==='semi',q=!fin&&!semi
 let g='<g transform="translate('+x+' '+y+')"><rect width="'+w+'" height="154" rx="14" fill="url(#'+(fin?'champ':'panel')+')" stroke="'+(fin?'#fed079':q?'#84c1a8':'#56947d')+'" stroke-width="'+(fin?3:2)+'" filter="url(#shade)"/>'
 g+='<path d="M1 77H'+(w-1)+'" stroke="'+(fin?'#a58251':'#699887')+'" stroke-opacity=".6" stroke-width="2"/>'
 rows.forEach((v,i)=>{
 const yc=39+77*i
 g+='<g id="row-'+index+'-'+i+'">'
 if(q){
 const fill=v?'#ffda91':'#86f3bc'
 g+='<circle cx="35" cy="'+yc+'" r="20" fill="#ffda91"/><text x="35" y="'+(yc+10)+'" text-anchor="middle" class="ink" font-size="29">'+(seeds.indexOf(v))+'</text>'
 if(!v)g+='<path d="M29 '+yc+'h12M35 '+(yc-6)+'v12" fill="none" stroke="'+fill+'" stroke-width="2.5"/>'
 g+='<text x="70" y="'+(yc+(v?16:13))+'" font-size="'+(v?48:38)+'" class="'+(winner ? (v===winner?'green':'muted') : '')+'">'+(v||'Plaza libre')+'</text>'
 }else{
 if(seeds.includes(v))g+=label(w/2,yc+16,v,winner&&v!==winner?'muted':fin&&winner?'gold':'green',48);else g+=label(w/2,yc+11,v,fin?'gold':'muted',fin?32:29).replace('spacing="3"','spacing=".3"')
 }
 g+='</g>'
 })
 return g+'</g>'
}
for(let side=0;side<2;side++){
 const q=side?1522:68,mid=side?1160:456
 tree('<g transform="'+(side?'translate(1920 0) scale(-1 1)':'')+'"><path d="M398 429H416Q427 429 427 440V673Q427 684 416 684H398M427 557H456M760 557H776Q787 557 787 568V641Q787 652 798 652H808" fill="none" stroke="#dbbd7a" stroke-width="4"/><circle cx="427" cy="557" r="6" fill="#ffe2a3"/></g>')
 tree(label(q+165,305,'CUARTOS','gold',35))
 tree(label(mid+152,438,'SEMIFINAL','gold',32))
 tree(pair(q,352,330,faces[side*2],'Q',matches[side*2].winner,side*2))
 tree(pair(q,607,330,faces[side*2+1],'Q',matches[side*2+1].winner,side*2+1))
 tree(pair(mid,480,304,matches[side+4].players.map((v,i)=>v||'Ganador '+'ABCD'[side*2+i]),'semi',matches[side+4].winner,side+4))
 for(let i=0;i<2;i++){
   let x=q+288,y=429+i*255
   tree('<circle cx="'+x+'" cy="'+y+'" r="22" fill="#122826" stroke="#78a996" stroke-width="2"/>'+label(x+1,y+9,'ABCD'[side*2+i],'gold',26))
 }
}
put('final',label(960,544,'FINAL','gold',49)+pair(808,575,304,matches[6].players.map((v,i)=>v||'Finalista '+(i+1)),'final',champion,6))

// WebView preloads before airtime. Keep the destination empty until start.
const game=games.indexOf(lastGame)
const win=matches[game]?.winner
if(!win || (champion && game!==6))return
const row=matches[game].players.indexOf(win)
const next=game<4?4+Math.floor(game/2):6
const dest=shadow.getElementById(game===6?'result-caption':'row-'+next+'-'+(game%2))
if(!dest||!dest.animate)return
const sx=[233,233,1687,1687,608,1312,960][game]
const sy=[391,646,391,646,519,519,614][game]+row*77
const tx=game<4?(game<2?608:1312):960
const ty=game<4?519+(game%2)*77:game<6?614+(game%2)*77:824
const svg=shadow.querySelector('svg')
svg.insertAdjacentHTML('beforeend',`
  <g id="advance" opacity="0">
    <rect x="-100" y="-33" width="200" height="66" rx="12" fill="url(#gold)" stroke="#fff1bc" stroke-width="2"/>
    <text class="ink" y="16" text-anchor="middle" font-size="48" letter-spacing="2">${win}</text>
  </g>
  <rect id="land" x="${tx-(game===6?275:149)}" y="${ty-36}" width="${game===6?550:298}" height="72"
    opacity="0" rx="11" fill="#ffd484" fill-opacity=".08" stroke="#ffd484" stroke-width="3"/>`)
const chip=shadow.getElementById('advance')
const land=shadow.getElementById('land')
dest.style.opacity='0'
return ()=>{
  // The committed score is always the resting frame, even if playback is interrupted.
  dest.style.opacity='1'
  const transform=(x,y,k=1)=>'translate('+x+'px,'+y+'px) scale('+k+')'
  const atSource=transform(sx,sy), atTarget=transform(tx,ty)
  dest.animate([{opacity:0},{opacity:0,offset:.81},{opacity:1}],{duration:3200})
  chip.animate([
    {opacity:0,transform:transform(sx,sy,.88),offset:0},
    {opacity:1,transform:atSource,offset:.10},
    {opacity:1,transform:atSource,offset:.35,easing:'cubic-bezier(.45,0,.2,1)'},
    {opacity:1,transform:atTarget,offset:.73},
    {opacity:1,transform:atTarget,offset:.83},
    {opacity:0,transform:atTarget,offset:1}
  ],{delay:320,duration:2800})
  land.animate([{opacity:0},{opacity:1,offset:.17},{opacity:.85,offset:.54},{opacity:0}],{delay:2370,duration:2200})
}
}
