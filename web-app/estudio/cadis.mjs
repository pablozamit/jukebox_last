// Local metres along Carrer de Cadis, from Tomasos towards Literat Azorín.
// Adapted from Ajuntament de València, CC BY 4.0, layers 223/217/112/307/151.
// See public/cadis.html for attribution and approximations.
export const origin=27.8
export const start=-origin,end=93.77-origin
export const near=-3.18,far=-15.3
export const trees=[
  [8.18,3.96],[17.03,4.06],[23.6,4.49],[30.01,3.78,1],[44.83,3.97],
  [52.53,4.75],[59.83,4.8],[67.58,4.03],[70.01,2.89],
  [18.88,-4.14],[25.85,-3.49,1],[32.25,-3.68],[39.15,-3.86],[46.36,-3.61],
  [53.97,-3.66,1],[61.18,-3.42],[68.17,-3.27,1],
].map(([d,y,small])=>({x:d-origin,z:y-9.98,small}))
// Parcel limits, portal number, entrance offset and approximate floor count.
export const blocks=[
 // Fit the built 6 m bar and terrace between the garage and the door at 54.
 [[-12,7,50,-2.53,8],[7,24.64,52,15.95,7],[24.64,36.9,54,31.9,7],
 [36.9,47.5,56,41.45,7],[47.5,56.11,58,51.8,6],[56.11,68.1,60,60.55,6],[68.1,74,62,69.3,7]],
 [[-18,-1.7,43,-10.72,5],[15.44,27.15,45,19.31,6],[27.15,40.22,47,32.61,4],
 [40.22,51.25,49,44.66,5],[51.25,62.75,51,55.26,5],[62.75,82.92,53,71.49,7]]
]
export const parked=[-2,15.9,35,48,62,72].map((d,i)=>({x:d-origin,z:-7.54,w:i%2?3.92:4.24,d:1.75}))
export const tables=[6.65,8.5,10.38,45.98,48.94,52.46].map(x=>({x,z:-12.93,w:.79,d:.79,parasol:x>45}))
export const furniture=[...trees.map(p=>({...p,w:.4,d:.4})),...parked,...tables,
  {x:-1.32,z:-4.73,w:.71,d:.19},{x:1.6,z:-4.58,w:1.59,d:2.24}]
export function outsideClear(x,z){
  return x>start&&x<end&&z>far+.36&&z<near-.34&&
    !furniture.some(b=>Math.abs(x-b.x)<b.w/2+.24&&Math.abs(z-b.z)<b.d/2+.24)
}
