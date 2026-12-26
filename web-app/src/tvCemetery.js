import skull from './tv-skull.svg'
export function cemetery(cast){
  const scene=document.createElement('div')
  scene.className='cemetery'
  scene.style.cssText='position:absolute;inset:0;z-index:20;background:#100e24;overflow:hidden'
  const row=(n,y,s)=>Array.from({length:n},(_,i)=>{
    const x=(i+.5)*1600/n
    return '<use href="#'+(i%3===0?'cross':'stone')+'" transform="translate('+x+' '+(y+19*Math.sin(i*9))+') scale('+s+') rotate('+(12*Math.sin(i*4))+')"/>'
  }).join('')
  scene.innerHTML=`<svg width="100%" height="100%" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
  <defs>
  <radialGradient id="sky" cx="50%" cy="28%" r="67%"><stop stop-color="#ffe4a0"/><stop offset=".23" stop-color="#bb5966"/><stop offset=".58" stop-color="#482553"/><stop offset="1" stop-color="#0e0b21"/></radialGradient>
  <radialGradient id="mist"><stop stop-color="#c5bafa" stop-opacity=".33"/><stop offset="1" stop-color="#ad83cb" stop-opacity="0"/></radialGradient>
  <radialGradient id="fire"><stop stop-color="#ffdf73"/><stop offset=".23" stop-color="#ff7514" stop-opacity=".75"/><stop offset="1" stop-color="#ff4514" stop-opacity="0"/></radialGradient>
  <linearGradient id="marble" x2="0" y2="1"><stop stop-color="#66526d"/><stop offset="1" stop-color="#191324"/></linearGradient>
  <g id="cross" fill="#120f23"><path d="M-12 0V-130H-60V-154H-12V-200H12V-154H60V-130H12V0Z"/><rect x="-45" y="-25" width="90" height="32"/></g>
  <g id="stone"><path d="M-55 0V-105A55 55 0 0 1 55 -105V0Z" fill="url(#marble)" stroke="#161026" stroke-width="8"/><text y="-66" fill="#181227" font-family="Georgia" font-weight="bold" font-size="32" text-anchor="middle">RIP</text></g>
  <g id="candle"><rect x="-10" y="-39" width="20" height="39" rx="3" fill="#c64c28"/><circle cy="-46" r="63" fill="url(#fire)"><animate attributeName="opacity" values=".65;1;.7;.95;.65" dur="1.3s" repeatCount="indefinite"/></circle><path d="M0 -39Q-12 -43 1 -67Q13 -39 0 -39" fill="#ffefac"/></g>
  <path id="bat" d="M0 0Q-16 -23 -40 -11Q-30 -8 -29 4Q-12 -1 0 13Q12 -1 29 4Q30 -8 40 -11Q16 -23 0 0" fill="#100b21"/>
  </defs>
  <rect width="1600" height="900" fill="url(#sky)"/>
  <circle cx="800" cy="251" r="152" fill="#ffe5ab"/>
  <g>${[0,1,2,3,4,5].map(i=>'<use href="#bat" transform="translate('+i*89+' '+(180+65*Math.sin(i*2))+') scale('+(i%2?.54:.86)+')"/>').join('')}<animateTransform attributeName="transform" type="translate" from="-540 150" to="1700 -90" dur="16s" repeatCount="indefinite"/></g>
  <path d="M0 354Q340 544 812 451T1600 342V900H0Z" fill="#35213d"/>
  ${row(29,475,.56)}
  <path d="M0 477Q385 400 830 503T1600 432V900H0Z" fill="#211831"/>
  ${row(16,606,.85)}
  <rect y="594" width="1600" height="310" fill="#110d21"/>
  <ellipse rx="1010" ry="124" cy="580" fill="url(#mist)"><animate attributeName="cx" values="230;1300;230" dur="20s" repeatCount="indefinite"/></ellipse>
  ${row(9,748,1.42)}
  <path d="M0 710Q740 799 1600 709V900H0Z" fill="#0b0917"/>
  <path d="M594 780V483Q594 429 648 429Q800 281 952 429Q1006 429 1006 483V780Z" fill="url(#marble)" stroke="#110e20" stroke-width="19"/>
  <image href="${skull}" x="719" y="426" width="162" height="162"/>
  <text x="800" y="656" text-anchor="middle" fill="#ffdaa1" font-family="Georgia" font-size="50" font-weight="bold">LA CATRINA</text>
  <path d="M677 697H923" stroke="#dcaa73" stroke-width="4"/>
  <rect x="548" y="754" width="504" height="56" rx="8" fill="#241a31"/>
  ${[138,290,319,475,560,602,638,965,1005,1043,1124,1305,1340,1494].map((x,i)=>'<use href="#candle" transform="translate('+x+' '+(805+35*Math.cos(i*3))+') scale('+(i%3?.86:1.55)+')"/>').join('')}
  </svg>`
  cast.append(scene)
  scene.firstElementChild.animate([{transform:'scale(1)'},{transform:'scale(1.13)'}],{duration:25000,fill:'forwards'})
}
