import { panelArt } from './lookArt';
import { hemArt } from './divas';

export function DressHem({item}) {
  const short = ['pleats','tutu'].includes(item.cut);
  const y = short ? 84 : item.cut==='flare' ? 87 : 92;
  const w = item.cut==='tutu' ? 32 : item.cut==='pleats' ? 24 : 28;
  return <svg viewBox="0 0 100 100" style={{position:'absolute',inset:0,width:'100%',height:'100%',margin:0,zIndex:3}}>
    <path d={`M33 70H67L${50+w} ${y}Q50 ${y+4} ${50-w} ${y}Z`} fill={item.trousers}/>
    {[0,1,2].map(n=><g key={n} transform={`translate(${32+n*12} 71) scale(.12 ${(y-71)/100})`}>
      {hemArt(item).map(([fill,d],i)=><path key={i} d={d} fill={fill} fillRule="evenodd"/>)}
    </g>)}
    <path d={`M${50-w} ${y}Q50 ${y+4} ${50+w} ${y}`} stroke={item.trim} fill="none" strokeWidth="2"/>
  </svg>;
}

export function Print({item}) {
  return <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{width:'100%',height:'100%',display:'block',borderRadius:'inherit'}}>
    {panelArt(item).map(([fill,d],i)=><path key={i} d={d} fill={fill} fillRule="evenodd"/>)}
  </svg>;
}

export function Headwear({item}) {
  const c=item.color, dark='#21192c', gold='#ffcb58', white='#fff0c1';
  const art={
    ribbon:<><path d="M50 20Q22 -2 29 28L50 22L71 28Q78 -2 50 20ZM48 20L34 31L42 33L50 22L58 33L66 31Z"/><circle fill="#ffabb9" cx="50" cy="21" r="4.5"/></>,
    hearts:<><path stroke={c} strokeWidth="2" d="M31 35H69"/>{[41,59].map(x=><path key={x} transform={`translate(${x} 35)`} stroke={c} strokeWidth="2.5" fill="#562444" d="M0 9C-19-4-4-10 0-3C4-10 19-4 0 9Z"/>)}</>,
    kitty:<>{[1,-1].map(s=><g key={s} transform={`translate(50 0) scale(${s} 1)`}><path fill={dark} d="M5 18L23 7L22 29Z"/><path d="M11 18L20 12L19 24Z"/></g>)}</>,
    pearls:<>{Array.from({length:11},(_,i)=><circle key={i} cx={50+19*Math.sin((i-5)*.28)} cy={31-15*Math.cos((i-5)*.28)} r="3" stroke="#d6af87" strokeWidth=".7"/>)}</>,
    cowgirl:<><path d="M22 18Q28 25 33 23L38 10Q50 14 62 10L67 23Q73 25 78 18Q80 34 50 31T22 18"/><path fill={white} d="M34 20H66L67 25H33Z"/><path fill={gold} d="M50 18l5 5-5 5-5-5Z"/></>,
    buns:<>{[30,70].map(x=><circle key={x} cx={x} cy="18" r="10" stroke={c} strokeWidth="2.5" fill="var(--avatar-hair)"/>)}</>,
    fascinator:<g transform="rotate(-14 43 23)"><path fill={dark} d="M20 20H62V25H20Z"/><path d="M27 10H54V20H27Z"/><ellipse cx="30" cy="11" rx="4" ry="9"/><circle fill={gold} cx="30" cy="21" r="4"/></g>,
    hibiscus:<>{[33,67].map(x=><ellipse key={x} cx={x} cy="47" rx="2.5" ry="5" fill={gold}/>)}{[0,72,144,216,288].map(a=><circle key={a} cx="68" cy="16" r="7" transform={`rotate(${a} 68 23)`}/>)}<circle cx="68" cy="23" r="5" fill={gold}/></>,
    luna:<><path d="M30 23H70V27H30ZM56 8A9 9 0 1 0 56 22A8 8 0 0 1 56 8Z"/><path fill="#48ddd9" d="M53 10L58 15L53 20L48 15Z"/></>,
    calaca:<><path fill={dark} d="M11 24H89V29H11ZM29 26L34 8H66L71 26Z"/><path stroke={gold} strokeWidth="2" d="M11 28H89"/>{[0,1,2,3,4].map(n=><circle key={n} fill={n%2?gold:c} cx={30+n*10} cy="21" r="6"/>)}</>,
    bandana:<><path d="M66 27l11-6-2 7 5 5-12-1ZM31 26Q50 22 69 26V32H31Z"/><path fill={white} d="M42 27l2 2-2 2-2-2Zm8-1 2 2-2 2-2-2Zm8 1 2 2-2 2-2-2Z"/></>,
    shades:<><path fill={dark} stroke={c} strokeWidth="2" d="M32 34h36M34 34h14q-1 14-13 6Zm18 0h14l-1 6q-12 8-13-6Z"/><path stroke={white} strokeWidth="1.5" d="M40 36l-2 4m20-4-2 4"/></>,
    beanie:<><path d="M32 27Q32 10 50 10T68 27Z"/><circle fill={white} cx="50" cy="10" r="5"/><rect fill="#b94826" x="30" y="23" width="40" height="8" rx="3"/><path stroke={white} strokeWidth="2" d="M31 26H69"/></>,
    western:<><path d="M24 18Q28 25 33 23L38 10Q50 14 62 10L67 23Q73 25 76 18Q80 34 50 31T24 18"/><path fill={dark} d="M34 20H66L67 25H33Z"/><path fill={gold} d="M50 18l5 5-5 5-5-5Z"/></>,
    phones:<><path d="M31 37C27 7 73 7 69 37" stroke={dark} strokeWidth="5" fill="none"/><path d="M30 33C30 9 70 9 70 33" stroke={c} strokeWidth="2" fill="none"/>{[24,62].map(x=><rect key={x} x={x} y="30" rx="5" width="14" height="16" stroke={dark} strokeWidth="3"/>)}</>,
    roses:<>{[0,1,2,3,4].map(i=><g key={i} transform={`translate(${30+i*10} ${19+(i-2)**2*2})`}><circle r="7" fill={i%2?'#b51345':c}/><circle r="4.3" fill="none" stroke="#ff98a7" strokeWidth="1.5"/><circle fill={gold} r="2.4"/></g>)}</>,
    visor:<><rect x="30" y="32" width="40" height="10" rx="2" stroke={dark} strokeWidth="2"/><path stroke={white} strokeWidth="2" d="M32 35H68"/><path stroke="#672573" strokeWidth="2" d="M36 34l4 7m20-7 4 7"/></>,
    topper:<><path d="M32 8H68L65 28H35Z"/><path stroke={dark} strokeWidth="5" strokeLinecap="round" d="M28 28H72M35 21H65"/><path fill={gold} d="M50 18l5 5-5 5-5-5Z"/></>,
    horns:<path d="M36 27Q21 23 30 6Q30 18 42 17ZM64 27Q79 23 70 6Q70 18 58 17Z"/>,
    crown:<><path d="M32 28L27 10L41 18L50 5L59 18L73 10L68 28Z"/><path stroke="#b63442" strokeWidth="3" d="M32 24H68"/>{[37,50,63].map(x=><circle key={x} cx={x} cy="23" r="3" fill="#33e4dd"/>)}</>,
  };
  return <svg viewBox="0 0 100 100" fill={c} style={{position:'absolute',inset:0,zIndex:5,width:'100%',height:'100%',margin:0}}>{art[item.style]}</svg>;
}
