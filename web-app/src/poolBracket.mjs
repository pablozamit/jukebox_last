// The draw is fixed. Only the seven winning seed numbers change.
export const names = ['', 'Alvaro', 'Pablo', 'Johnny', 'Joe', 'Nidal', 'Fer', 'Angel', 'Eric']
export const games = ['A','B','C','D','S1','S2','F']
export function bracket(score) {
  if(typeof score !== 'string' || !/^[0-8]{7}$/.test(score)) throw Error('Marcador inválido')
  const wins = Array.from(score, Number)
  const pairs = [[1,3],[2,4],[5,7],[6,8],wins.slice(0,2),wins.slice(2,4),wins.slice(4,6)]
  return pairs.map((pair,i) => {
    const winner = wins[i]
    if(winner && (!pair.includes(winner) || pair.includes(0))) throw Error('Cruce inválido en '+games[i])
    return {players:pair.map(n=>names[n]), winner:names[winner]}
  })
}
function key(text) {
  return text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim()
}
export function record(score, game, player, correct=false) {
  const rows=bracket(score)
  const index=games.indexOf(game.toUpperCase())
  if(index<0) throw Error('Indica A, B, C, D, S1, S2 o F')
  const row=rows[index]
  const winner=names.findIndex(n=>key(n)===key(player))
  if(winner<1 || !row.players.includes(names[winner]) || row.players.includes(''))
    throw Error('Comprueba el cruce '+game+' y sus clasificados')
  if(row.winner===names[winner])return score
  if(row.winner&&!correct)throw Error('Resultado ya registrado. Para corregirlo indica --corregir')
  const next=score.slice(0,index)+winner+score.slice(index+1)
  bracket(next)
  return next
}
