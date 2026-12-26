const gold='#ffcd62', red='#ef2851', ice='#fff7e2', black='#1e1527', mint='#3de5c8';
const range=n=>Array.from({length:n},(_,i)=>i);
const dot=(x,y,r)=>`M${x-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0`;
const star=(x,y,r)=>`M${x} ${y-r}l${r*.25} ${r*.75} ${r*.75} ${r*.25} ${-r*.75} ${r*.25} ${-r*.25} ${r*.75} ${-r*.25} ${-r*.75} ${-r*.75} ${-r*.25} ${r*.75} ${-r*.25}Z`;
const flower=(x,y,r,color=ice)=>[
  ...range(6).map(i=>[color,dot(x+Math.cos(i*Math.PI/3)*r*.65,y+Math.sin(i*Math.PI/3)*r*.65,r*.43)]),
  [gold,dot(x,y,r*.45)],
];
const dots=range(5).map(i=>range(5).map(j=>dot(10+j*20+(i%2)*8,10+i*20,5)).join('')).join('');
const glitter=range(15).map(i=>star(8+(i*29)%87,6+(i*37)%86,i%3===0?8:4)).join('');
const belt=(color,buckle=gold)=>[[color,'M0 72H100V86H0Z'],[buckle,'M39 71H61V87H39ZM44 75H56V83H44Z']];
const bow=(color)=>[[color,'M24 13Q26 6 50 22Q74 6 76 13V36Q72 42 50 27Q28 42 24 36Z'],[gold,dot(50,24,6)]];
const laces=range(4).flatMap(i=>[
  ['#e1bedf',`M33 ${20+i*13}l34 13v4l-34-13Z`],
  ['#e1bedf',`M67 ${20+i*13}l-34 13v4l34-13Z`],
]);
export function dressArt(item, back=false) {
  const c=item.trim;
  switch(item.style){
    case 'daisy':return [...flower(27,30,15),...flower(65,49,20),...flower(20,66,8),...belt(c,ice)];
    case 'swing':return [[ice,dots],[black,'M0 0H100L50 35Z'],...belt(black),...bow(red)];
    case 'punk':return [[ice,'M8 8H92V17H8Z'],[c,'M55 15H73L52 39H69L31 71L41 49H27Z'],...belt('#a62547',ice)];
    case 'ballet':return [[c,'M0 4Q45 21 73 70H54Q29 36 0 26Z'],[ice,'M100 6L20 65H0L100 0Z'],...belt(c,ice)];
    case 'rodeo':return [[c,'M0 66H100V100H0ZM0 0H100L50 35Z'],[ice,back?'M0 15L50 36L100 15V24L50 45L0 24Z':'M15 0H35L50 27L65 0H85L68 38L50 28L32 38Z M48 28H52V65H48Z'],[gold,star(22,51,13)+star(78,51,13)],...belt(black)];
    case 'mirror':return [[c,'M0 10L50 54L100 10V25L50 68L0 25Z'],[ice,glitter],...belt('#c17ed7',ice)];
    case 'goth':return [['#753775','M13 0H87L68 72H32Z'],...laces,...(back?[]:bow('#bd124d')),...belt(black,c)];
    case 'rumba':return [[red,'M0 0H100V12Q72 11 67 21Q49 12 38 29Q14 17 0 44Z'],[c,'M0 67L100 25V35L0 77Z'],...flower(68,38,19,'#ff4538'),...belt(red)];
    case 'nova':return [[c,glitter],[gold,'M36 17A24 24 0 1 0 74 43A23 23 0 0 1 36 17Z'],[ice,star(58,32,14)],...belt(c,ice)];
    case 'reina':return [[c,'M0 4Q50 55 100 4V12Q50 65 0 12Z'],[mint,'M0 15L28 30L15 34ZM100 15L72 30L85 34Z'],...flower(28,38,14,red),...flower(72,38,14,red),...flower(50,50,16,'#ff8134'),...belt('#ee275d')];
    default:return [];
  }
}

export const hasSkirt = top => Boolean(top?.cut && !['jacket','flares'].includes(top.cut));
export const hemArt = item => {
  const edge=[item.trim,'M0 82H100V93H0Z'];
  switch(item.cut){
    case 'flare':return item.style==='swing'?[[ice,dots],[black,'M0 78H100V94H0Z']]:[...flower(27,43,17),...flower(80,53,14),edge];
    case 'pleats':return [[black,'M12 0H27V100H12ZM62 0H77V100H62Z'],['#4d1f39','M0 14H100V31H0ZM0 64H100V81H0Z'],[ice,'M0 37H100V41H0ZM38 0H42V100H38Z']];
    case 'tutu':return [[ice,glitter],edge];
    case 'lace':return [['#492852','M0 0H100V46L75 76L50 46L25 76L0 46Z'],edge];
    case 'ruffles':return [[red,'M0 62H100V80H0Z'],edge];
    case 'gown':return [[gold,glitter],edge];
    case 'fiesta':return [[mint,'M0 62Q50 2 100 62V70Q50 15 0 70Z'],...flower(50,40,23,red),...flower(12,60,11,'#eb7027'),edge];
    default:return [];
  }
};
