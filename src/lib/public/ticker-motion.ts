// Reflect at an edge rather than restarting or jumping. Keep fractional
// positions between frames so movement remains smooth at different refresh rates.
export function advanceTicker(position:number,direction:1|-1,max:number,distance:number){
  if(max<=0)return {position:0,direction};
  const cycle=2*max;
  const phase=direction===1?Math.max(0,Math.min(max,position)):cycle-Math.max(0,Math.min(max,position));
  const next=((phase+Math.max(0,distance))%cycle+cycle)%cycle;
  return {position:next<=max?next:cycle-next,direction:(next<max?1:-1) as 1|-1};
}
