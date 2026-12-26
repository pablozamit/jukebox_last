const minInterval=30*60*1000
const madrid=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Madrid',hour:'2-digit',hourCycle:'h23'})

export function tardeoDue(now,last){
  return Number.isFinite(now)&&(!last||now-last>=minInterval)
}

export function offerLine(now,en){
  const h=Number(madrid.format(now))
  if(h>=21||h<6)return en?'Next happy hour · until 9 pm':'Próximo tardeo · hasta las 21:00'
  return en?'Every day until 9 pm':'Todos los días hasta las 21:00'
}

// The WebView shares its profile across songs. Keep this independent of the
// DJ history so an ad does not advance the usual programme.
export function tardeoSlot(host){
  const key='catrina.tv.tardeo.v1'+(host?'.bar':'.web')
  const poster=new Image()
  poster.alt='Tardeo · Spritz + Gilda'
  poster.className='tardeo-poster'
  poster.src='/tardeo-spritz.jpg'
  let last=0
  return now=>{
    if(!poster.complete||!poster.naturalWidth||document.hidden)return null
    try{
      last=Number(localStorage.getItem(key))||last
      if(!tardeoDue(now,last))return null
      localStorage.setItem(key,String(now))
    }catch{
      // Never show an ad on every track if this PC cannot persist its timestamp.
      if(host||!tardeoDue(now,last))return null
    }
    last=now
    return poster
  }
}

export function showTardeo(board,poster,node,logo,now,en){
  const copy=node('div','tardeo-copy')
  const brand=node('div','tardeo-brand')
  brand.append(logo.cloneNode(),'La Catrina')
  const offer=node('div','tardeo-offer')
  offer.append('Spritz ',node('span','','+'),' Gilda')
  const price=node('div','tardeo-price')
  price.append(node('small','',en?'From':'Desde'),en?'€8':'8 €')
  const hours=node('div','tardeo-hours',offerLine(now,en))
  copy.append(brand,offer,price,hours)
  board.replaceChildren(poster,copy)
}
