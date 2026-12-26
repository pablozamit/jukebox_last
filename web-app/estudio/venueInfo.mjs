export const reviewUrl='https://search.google.com/local/writereview?placeid=ChIJ13ZwFMtIYA0RXd2gtnk2_oc'
// Apertura de lunes a jueves corregida por el bar el 16/12/2026.
export const barHours=[
  {es:'Lunes a jueves',en:'Monday to Thursday',short:'LUN – JUE',time:'19:00 – 00:00'},
  {es:'Viernes y sábado',en:'Friday and Saturday',short:'VIE – SÁB',time:'18:00 – 01:00'},
]
export function menuUrl(lang,embedded=false){
  const url=new URL('https://www.lacatrina-cocktails-rock.com/menu-1')
  if(lang==='en')url.searchParams.set('lang','en')
  if(embedded)url.searchParams.set('showMobileView','true')
  return url.href
}

// House rotation followed by a short guide to WPA eight-ball, section 4.
export const copy={
  es:{
    poolPrice:'Billar · 1 €',footballPrice:'Futbolín · 1 € = 9 bolas',
    poolHint:'Toca la mesa para mover las bolas.',
    footballHint:'Si no salen las 9 bolas, pide las que falten en la barra.',
    toPool:'Billar',toFootball:'Futbolín',shoot:'Mover las bolas',kick:'Mover la pelota',
    stats:'Ver estadísticas',menu:'Ver carta',menuTitle:'Carta de La Catrina',external:'Abrir en otra pestaña',
    close:'Cerrar',loading:'Cargando la carta…',rules:'Reglas del billar',ball:'Bola 8',king:'Rey de la mesa',
    rotation:'Apunta tu nombre en la pizarra del bar. Quien gana se queda en la mesa y juega contra la siguiente persona de la lista. Si pierdes y quieres repetir, vuelve a apuntarte al final.',
    steps:[
      ['Saque','Mete una bola o haz que al menos cuatro bolas toquen banda. Si metes una sin falta, sigues tirando. La mesa sigue abierta. Si entra la 8 en un saque legal, se repone o se repite el saque.'],
      ['Lisas o rayadas','Tras el saque, la primera bola que metas legalmente en la tronera anunciada define tu grupo. Las lisas son del 1 al 7 y las rayadas del 9 al 15.'],
      ['Tu turno','Anuncia bola y tronera si el tiro no es obvio. Toca primero una de las tuyas. Si la metes legalmente, sigues. Si fallas, pasa el turno.'],
      ['Faltas','Si metes la blanca, tocas primero una bola incorrecta o, tras el contacto, no entra ninguna bola ni hay banda, tu rival tiene blanca en mano.'],
      ['La negra','Cuando hayas metido tus siete bolas, anuncia la tronera de la 8. Si la metes ahí sin falta, ganas. Después del saque, pierdes si la metes antes de tiempo, en otra tronera o con falta, o si sale de la mesa.'],
    ],
    exit:'Salir del bar',question:'¿Quieres salir de La Catrina?',yes:'Sí',no:'No',
    review:'¿Te gustaría dejar una reseña sobre el bar en Google?',
    why:'Para nosotros es muy importante saber en qué podemos mejorar.',
    write:'Dejar una reseña en Google',skip:'Ahora no',thanks:'¡Gracias por venir!',again:'Volver a entrar',
  },
  en:{
    poolPrice:'Pool · €1',footballPrice:'Foosball · €1 = 9 balls',
    poolHint:'Tap the table to move the balls.',
    footballHint:'If you get fewer than 9 balls, ask at the bar for the rest.',
    toPool:'Pool',toFootball:'Foosball',shoot:'Move the balls',kick:'Kick the ball',
    stats:'View stats',menu:'View menu',menuTitle:'La Catrina menu',external:'Open in new tab',
    close:'Close',loading:'Loading menu…',rules:'Pool rules',ball:'8-ball',king:'King of the table',
    rotation:'Write your name on the chalkboard at the bar. The winner stays on and plays the next person on the list. If you lose and want another game, add your name at the bottom.',
    steps:[
      ['Break','Pocket a ball or drive at least four object balls to a rail. If you pocket a ball without fouling, keep shooting. The table stays open. If the 8 drops on a legal break, spot it or break again.'],
      ['Solids or stripes','After the break, the first ball you legally sink in the called pocket determines your group. Solids are 1–7 and stripes are 9–15.'],
      ['Your turn','Call the ball and pocket unless the shot is obvious. Hit your group first. Keep playing if you make the shot legally. A miss ends your turn.'],
      ['Fouls','A scratch, hitting the wrong ball first, or failing to pocket a ball or reach a rail after contact gives your opponent ball in hand.'],
      ['The 8-ball','Once you clear your seven balls, call a pocket for the 8. Sink it there legally to win. After the break, you lose if you sink it early, in the wrong pocket or on a foul, or drive it off the table.'],
    ],
    exit:'Leave the bar',question:'Do you want to leave La Catrina?',yes:'Yes',no:'No',
    review:'Would you like to leave a review of the bar on Google?',
    why:'It really helps us to know where we can improve.',
    write:'Leave a Google review',skip:'Not now',thanks:'Thanks for coming!',again:'Come back in',
  },
}
