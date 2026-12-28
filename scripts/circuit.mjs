import { dayMs, iso, stats } from './activity.mjs';

// The calendar renderer and route planner share the exact same grid geometry.
export const lapSeconds=13.08;
export function layout(data, small=false) {
  const {start,end}=stats(data);
  const first=start-new Date(start).getUTCDay()*dayMs;
  const weeks=Math.floor((end-first)/(7*dayMs))+1;
  const rows=small?2:1;
  const cols=Math.ceil(weeks/rows);
  const w=small?408:860, h=small?390:272;
  const sw=small?8.6:10, step=small?12.5:14.5;
  const top=small?113:123;
  const right=w-(small?25:22);
  const left=right-(cols-1)*step-sw;
  return {start,end,first,weeks,rows,cols,w,h,sw,step,top,right,left,stride:131};
}

// Bound the active weekdays. In quiet stretches, add broad turns instead
// of a straight run across the whole calendar. Lane indices denote gaps.
function boundaries(data, first, week) {
  const active=[];
  for (let day=0;day<7;day++) {
    if(data.days[iso(first+(7*week+day)*dayMs)])active.push(day);
  }
  if(active.length) {
    const upper=Math.min(3,active[0]);
    const lower=Math.max(4,active.at(-1)+1);
    return [upper,Math.max(upper+2,lower)];
  }
  const upper=[2,1,3,2,1,2,3,1,3,2,1,2,3];
  const lower=[5,6,5,4,6,5,6,4,6,5,4,5,6];
  return [upper[Math.floor(week/4)%upper.length],lower[Math.floor((week+2)/4)%lower.length]];
}

export function waypoints(data,small=false) {
  const {first,cols,rows,step,top,left,sw,weeks,right,stride}=layout(data,small);
  const gap=(step-sw)/2;
  const bands=[];
  for(let row=0;row<rows;row++){
    const edges=[[],[]];
    const n=Math.min(cols,weeks-row*cols);
    for(let i=0;i<n;i++){
      const lanes=boundaries(data,first,i+row*cols);
      for(let j=0;j<2;j++) {
        const x=left-gap+i*step;
        const y=top+row*stride-gap+lanes[j]*step;
        const edge=edges[j];
        if(edge.at(-1)?.[1]===y)edge.at(-1)[0]=x+step;
        else edge.push([x,y],[x+step,y]);
      }
    }
    bands.push(edges);
  }
  const [upper,lower]=bands[0];
  if(!small)return [...upper,...lower.reverse()];
  // Continue the same lap through both mobile rows along two right-hand lanes.
  const [upper2,lower2]=bands[1];
  lower2.at(-1)[0]=upper.at(-1)[0]=right+gap+14;
  upper2.at(-1)[0]=lower.at(-1)[0]=right+gap+5;
  return [...upper,...lower2.reverse(),...upper2,...lower.reverse()];
}

// Fillet each right-angle bend. Estimate the arc length for a seamless wrap.
export function makeLap(points,small=false) {
  const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const near=(a,b)=>{
    const f=Math.min(.45,(small?2.5:3.2)/dist(a,b));
    return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f];
  };
  const corners=points.map((p,i)=>[
    near(p,points.at(i-1)),p,near(p,points[(i+1)%points.length])
  ]);
  let length=0, last=corners.at(-1)[2], d='M'+last;
  for(const [a,b,c] of corners) {
    length+=dist(last,a);
    d+=' L'+a+' Q'+b+' '+c;
    last=a;
    for(let i=1;i<=32;i++) {
      const u=i/32;
      const pt=c.map((p,j)=>a[j]*(1-u)**2+2*b[j]*u*(1-u)+p*u*u);
      length+=dist(last,pt);
      last=pt;
    }
  }
  return {d:d.replace(/\d+\.\d+/g,n=>Number(n).toFixed(2))+'Z',length:+length.toFixed(3)};
}

export function circuit(data,small,time=null) {
  const {length,d}=makeLap(waypoints(data,small),small);
  const pos=length*(.385+(time===null?0:(time%lapSeconds)/lapSeconds));
  const unit=small ? .83 : 1;
  const trails=[[122,1.5,.18],[94,1.65,.28],[62,1.85,.40],[38,2.1,.65],[16,2.25,1],
                [.05,19,.12],[.05,11,.31],[.05,4.35,1]];
  const styles=[];
  const moving=trails.map(([distance,width,opacity],i)=>{
    const size=distance*unit, offset=(distance>1?size:0)-pos;
    if(time===null) styles.push(`
      .trail${i} { animation: trail${i} ${lapSeconds}s linear infinite }
      @keyframes trail${i} { from { stroke-dashoffset:${offset}px } to { stroke-dashoffset:${offset-length}px } }`);
    return `<use xlink:href="#lap" class="trail${i}" stroke="${distance>1?'#43ffc3':'#ddfff1'}" stroke-width="${width*unit}" opacity="${opacity}" stroke-dashoffset="${offset}" stroke-dasharray="${size} ${length-size}"/>`;
  }).join('\n');
  return `<defs><path id="lap" d="${d}"/></defs>
<style>@media (prefers-reduced-motion:no-preference){${styles.join('')}}</style>
<g fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <use xlink:href="#lap" stroke="#286151" stroke-width="${unit}" opacity=".86"/>
  ${moving}
</g>`;
}

function contours() {
  const paths=[];
  for(let i=-7;i<=19;i++) {
    const y=10*i;
    const shift=20*Math.sin(i*.25);
    const d='M-135 '+(y+42)+' C-15 '+(y+46)+' '+(40+shift)+' '+(y-73)+' '+(155+shift)+' '+(y-22)
      +' S'+(262+shift)+' '+(y+54)+' 364 '+(y+8)+' S459 '+(y-51)+' 526 '+(y-54);
    paths.push(`<path d="${d}" opacity="${i%4===0 ? .74 : .4}"/>`);
  }
  return paths.join('');
}

export function backdrop(small) {
  const tr=small?'translate(188 -8) scale(.58)':'translate(400 -25) scale(1.14)';
  return `<defs>
    <linearGradient id="terrain"><stop stop-color="#0a1115" stop-opacity="0"/><stop offset=".4" stop-color="#0b3228" stop-opacity=".48"/><stop offset=".89" stop-color="#105341" stop-opacity=".8"/><stop offset="1" stop-color="#0b241f"/></linearGradient>
    <linearGradient id="lines"><stop stop-color="#307663" stop-opacity="0"/><stop offset=".34" stop-color="#408c74"/><stop offset="1" stop-color="#459379"/></linearGradient>
    <clipPath id="bounds"><rect x="1" y="1" width="${small?406:858}" height="75" rx="8"/></clipPath>
  </defs>

  <g clip-path="url(#bounds)" aria-hidden="true">
    <g transform="${tr}">
      <rect x="-118" y="-24" width="560" height="190" fill="url(#terrain)"/>
      <g stroke="url(#lines)" stroke-width=".85" fill="none">${contours()}</g>
    </g>
  </g>`;
}
