import { dressArt } from './divas.js';
// Vector panels are shared by the small profile portraits and the mesh texture.
const circle = (x,y,r) => `M${x-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0`;
const ivory='#fff3d4', ink='#151224', red='#f74243', aqua='#4be4e4';
const panels = {
  mariner: c => [[ivory,'M0 22H100V31H0ZM0 42H100V51H0ZM0 62H100V71H0ZM0 82H100V91H0Z'],
    ['#143056','M12 0H88L50 48Z'],[c,'M20 0L50 27L80 0H91L57 36L64 62L50 72L36 62L43 36L9 0Z']],
  bowling: c => [[c,'M17 0H37V100H17ZM63 0H83V100H63Z'],[ink,'M20 0H80L65 23L50 9L35 23Z M48 11H52V100H48Z'],
    [ivory,[28,44,60,76].map(y=>circle(50,y,2.4)).join('')],[red,circle(72,42,10)],[ivory,circle(69,38,2)+circle(75,38,2)+circle(72,43,2)]],
  bolt: c => [[ink,'M0 0H100V18L0 91Z'],[ivory,'M7 67L90 9L92 15L10 73Z'],
    [red,'M54 12H78L56 42H72L32 91L43 57H26Z'],[c,'M49 10H73L51 40H67L27 89L38 55H21Z']],
  eight: c => [[c,'M0 6H100V12H0ZM0 80H100V86H0Z'],[ink,circle(50,45,34)],[ivory,circle(50,45,24)],
    [ink,circle(50,37,11)+circle(50,37,4)],[ink,circle(50,53,12)+circle(50,53,5)]],
  sunset: c => [['#ffbd49',circle(50,43,32)],[c,'M18 37H82V48H18ZM21 49H79V57H21ZM25 58H75V64H25ZM31 65H69V69H31Z'],
    ['#392061','M0 66L30 44L54 64L69 51L100 72V100H0Z'],[aqua,'M0 63L30 42L50 60L30 48L0 70ZM0 71H100V75H0ZM0 82H100V85H0ZM47 74L19 100H12L43 74ZM53 74L81 100H88L57 74Z']],
  rider: c => [[c,'M20 0H80L59 78H42Z'],['#535365','M9 0H25L58 85L15 35L26 27H8ZM91 0H75L54 53L64 63L86 39L76 30H92Z'],
    [ivory,'M18 0L61 81V100H56V81L13 0ZM76 0H81L57 51L54 45Z'+circle(29,35,3)+circle(71,35,3)],[ink,'M0 82H100V97H0Z'],[c,'M43 83H62V96H43Z']],
  bones: c => [[c,'M47 6H53V86H47Z'],...Array.from({length:5},(_,i)=>[c,`M50 ${17+i*13}q${-38+i*4} -10 ${-38+i*4} 10q8 -11 ${38-i*4} -2q${30-i*4} -9 ${38-i*4} 2q0 -20 ${-38+i*4} -10Z`])],
  blaze: c => [[red,'M0 98V26Q23 50 17 64Q39 53 24 15Q52 32 46 60Q66 39 61 4Q90 26 75 58Q90 52 100 19V100Z'],
    [c,'M0 100V60Q27 81 33 49Q52 68 45 83Q70 63 65 34Q82 59 72 78L100 57V100Z'],['#ffe467','M8 100L19 83L25 90L38 70L47 93L65 66L63 92L90 78L83 100Z']],
  charro: c => [[ivory,'M25 0H75L50 63Z'],[c,'M15 0H24L50 61L76 0H85L50 75ZM0 82H100V90H0Z'],
    [red,'M26 6L50 15L74 6V33L50 23L26 33ZM0 90H100V100H0Z'],[c,[40,55,70].map(y=>circle(21,y,4)+circle(79,y,4)).join('')+circle(50,18,6)]],
  encore: c => [[ink,'M0 0H100V14L50 59L0 14ZM0 64L50 86L100 64V100H0Z'],[c,'M0 19L50 60L100 19V31L50 72L0 31Z'],
    [ink,circle(50,46,32)],[c,circle(50,46,29)],['#e29519',circle(50,46,24)+circle(50,46,20)+circle(50,46,17)+circle(50,46,13)],
    [ink,circle(50,46,11)],[ivory,circle(50,46,4)+'M12 5L15 14L24 17L15 20L12 29L9 20L0 17L9 14ZM83 57L87 67L97 71L87 75L83 85L79 75L69 71L79 67Z']],
};
export const panelArt = item => item.cut ? dressArt(item) : panels[item.style](item.trim);
export function outfitColors(equipped, top, bottom, shoes) {
  return {
    bottom: bottom.id === 'jeans' && top?.trousers || bottom.color,
    shoes: shoes.id === 'sneakers' && top?.footwear || shoes.color,
    sleeve: top?.style === 'bowling' ? top.trim : top?.color,
    ...equipped?.colors,
  };
}
