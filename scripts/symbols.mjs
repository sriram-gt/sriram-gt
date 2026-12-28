// Piecewise keyframes are shared by the SVG animation and the local preview renderer.
const seconds=6.54;
export const symbols=['stacklens','vulnora','ev-trip-planner','signal','index'];
export function mark(name, time=null) {
  const red='#fa4051', gray='#a19f9b';
  const path=(d,accent=false,props='')=>`<path d="${d}" stroke="${accent?red:gray}" ${props}/>`;
  const dot=(x,y,r=3,accent=false)=>`<circle cx="${x}" cy="${y}" r="${r}" stroke="none" fill="${accent?red:gray}"/>`;
  let css='',seq=0,shape='';
  function animate(keys,body,property='translate') {
    const id='part'+(seq++);
    const rule=v=>property==='translate'?'transform:translateY('+v+'px)':property+':'+v;
    const rest=rule(keys[0][1]);
    let style=rest;
    if(time===null) {
      const frames=keys.map(([t,v])=>(t*100/seconds).toFixed(3)+'%{'+rule(v)+'}').join('');
      css+=`@keyframes ${id}{${frames}} .${id}{animation:${id} ${seconds}s ease-in-out infinite}\n`;
    } else {
      const t=time%seconds;
      const i=keys.findIndex(([offset])=>offset>t);
      if(i>0) {
        const [a,p]=keys[i-1], [b,q]=keys[i];
        const mix=(1-Math.cos(Math.PI*(t-a)/(b-a)))/2;
        style=rule(p+(q-p)*mix);
      }
    }
    if(time!==null && property==='translate')return '<g transform="translate(0 '+parseFloat(style.split('(')[1])+')">'+body+'</g>';
    return '<g class="'+id+'" style="'+style+'">'+body+'</g>';
  }
  const tween = (from,to,hold,back,shift) => [[0,0],[from,0],[to,shift],[hold,shift],[back,0],[seconds,0]];
  switch(name) {
    case 'stacklens':
      shape=animate(tween(.07,.85,1.25,1.99,-6.4),path('M5 16l16 8 16 -8 -16 -8Z',true))
        +path('M5 23.5l16 8 16 -8')+animate(tween(.07,.85,1.25,1.99,6.4),path('M5 31l16 8 16 -8'));
      break;
    case 'vulnora':
      shape=path('M4 13V9q0-3 3-3h4M31 6h4q3 0 3 3v4M38 33v4q0 3-3 3h-4M11 40H7q-3 0-3-3v-4')
        +path('M12 16H25M16 21H30M16 26H25M12 31H21')
        +animate(tween(1.62,2.68,2.94,3.95,24),path('M8 11H34',true,'stroke-width="2.3"'));
      break;
    case 'ev-trip-planner': {
      const curve='M10 36.5H28a6.75 6.75 0 0 0 0-13.5H14a6.75 6.75 0 0 1 0-13.5H32';
      const reveal=[[0,93],[3.45,93],[6,0],[6.09,0],[6.52,-93],[seconds,-93]];
      shape=path(curve)+dot(10,36.5,3.5,true)+dot(32,9.5,3.5)
        +animate(reveal,path(curve,true,'stroke-dasharray="93 93"'),'stroke-dashoffset')
        +animate([[0,0],[5.85,0],[6,1],[6.28,1],[6.51,0],[seconds,0]],dot(32,9.5,3.6,true),'opacity');
      break;
    }
    case 'signal':
      shape=[5,9,15,10,6,12,4].map((v,i)=>animate(tween(.2+i*.18,1+i*.18,1.6+i*.18,2.5+i*.18,i%2?5:-4),
        path('M'+(3+6*i)+' '+(23-v)+'v'+(v*2),i===2,'stroke-width="2.5"'))).join('');
      break;
    case 'index':
      shape=path('M5 12H36M5 23H36M5 34H36')+dot(14,12)+dot(31,23)+dot(9,34)
        +animate(tween(3,4.4,4.8,6.2,22),dot(21,12,4,true));
      break;
    default: throw new Error('Unknown symbol: '+name);
  }
  return `<style>@media (prefers-reduced-motion:no-preference){${css}}</style>
<g fill="none" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${shape}</g>`;
}
