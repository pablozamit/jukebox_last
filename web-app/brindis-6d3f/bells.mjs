// Public-domain score: Mildred J. Hill, Good-Morning to All,
// Song Stories for the Kindergarten, 1893, p. 3. Single pickup in each phrase.
// https://commons.wikimedia.org/wiki/File:GoodMorningToAll_1893_song.jpg
// Synthesize the notes locally without any recording or samples.
export const rate=32000
export function music(){
  const samples=new Float32Array(25*rate)
  const beat=.936
  function key(at,note,length,gain,bell=false){
    const freq=440*2**((note-69)/12),start=Math.round((.53+at*beat)*rate)
    const stop=Math.min(samples.length,start+Math.floor((length*beat+1)*rate))
    const pitch=2*Math.PI*freq
    for(let i=start;i<stop;i++){
      const t=(i-start)/rate,p=pitch*t
      const attack=Math.min(1,t/.01),release=Math.exp(-Math.max(0,t-length*beat)*8)
      const tone=Math.sin(p)+.34*Math.sin(2.002*p)*Math.exp(-2*t)+.18*Math.sin(3.008*p)*Math.exp(-4*t)
      const chime=bell?.53*Math.sin(2.001*p)*Math.exp(-.6*t)+.16*Math.sin(4.09*p)*Math.exp(-3.9*t):0
      samples[i]+=gain*attack*release*(tone+chime)*Math.exp(-(bell?1.32:1.9)*t)
    }
  }
  const melody=[62,64,62,67,66,null,62,64,62,69,67,null,62,74,71,67,66,64,72,71,67,69,67]
  melody.forEach((note,i)=>{
    if(!note)return
    key(i,note,i===22?3.5:!melody[i+1]?1.97:.96,.29,true)
  })
  // Piano accompaniment and held final chord from the same score.
  for(const [at,len,...chord] of [
    [1,3,43],[1,2,50,59],[3,1,50,59],[4,2,50,60],[4,3,45],[6,1,50],
    [7,3,38],[7,2,43,59],[9,1,43,59],[10,2,43,50,59],[12,1,43,55,59],
    [13,2,47,55,64],[13,1,67],[15,1,47,55,64],[16,2,48,55],[16,1,64],[17,1,60],
    [18,1,45,52,57,59],[19,3,50,64],[21,1,53,59],[22,3.8,43,50,55,59]
  ])chord.forEach((n,j)=>key(at+.014*j,n,len,.087))
  for(let i=0;i<samples.length;i++){
    const echo=(d,g)=>i>=d?samples[i-d]*g:0
    samples[i]+=echo(3700,.12)+echo(6960,.09)+echo(12080,.053)
  }
  for(let i=0;i<samples.length;i++)samples[i]=.95*Math.tanh(samples[i]*1.43)*Math.min(1,(samples.length-i)/9500)
  return samples
}
