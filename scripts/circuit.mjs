import { dayMs, stats } from './activity.mjs';

// The calendar renderer and light sweep share the same grid geometry.
export const scanSeconds=9;
export function layout(data, small=false) {
  const {start,end}=stats(data);
  const first=start-new Date(start).getUTCDay()*dayMs;
  const weeks=Math.floor((end-first)/(7*dayMs))+1;
  const rows=small?2:1;
  const cols=Math.ceil(weeks/rows);
  const w=small?408:860, h=small?350:226;
  const sw=small?8.6:10, step=small?12.5:14.5;
  const top=small?77:78;
  const right=w-(small?25:22);
  const left=right-(cols-1)*step-sw;
  return {start,end,first,weeks,rows,cols,w,h,sw,step,top,right,left,stride:124};
}


export function scan(layout, row, lit, time) {
  const {left, right, sw, top, stride, step} = layout;
  const y=top+stride*row;
  const height=step*6+sw;
  const distance=right-left+124;
  const cycle=scanSeconds*layout.rows;
  const phase=((time??0)/cycle-row/layout.rows+1)%1;
  const motion=time===null
    ? '<style>.scan'+row+'{opacity:0}@media (prefers-reduced-motion:no-preference){.scan'+row+'{opacity:1;animation: travel '+cycle+'s '+(row*scanSeconds-cycle)+'s linear infinite}}</style>'
    : '';
  const x=time===null?0:phase*distance*layout.rows;
  return `<defs>
    <clipPath id="area${row}"><rect x="${left-1}" y="${y-5}" width="${right-left+2}" height="${height+10}"/></clipPath>
    <clipPath id="lit${row}">${lit.join('')}</clipPath>
  </defs>${motion}
  <g clip-path="url(#area${row})">
    <g clip-path="url(#lit${row})"><g class="scan${row}" transform="translate(${x} 0)">
      <rect x="${left-120}" y="${y}" width="104" height="${height}" fill="url(#afterglow)"/>
    </g></g>
    <g class="scan${row}" transform="translate(${x} 0)">
      <rect x="${left-35}" y="${y}" width="32" height="${height}" fill="url(#haze)"/>
      <path d="M${left-19} ${y-3}v${height+6}" stroke="#cbfff0" stroke-opacity=".78" stroke-linecap="round"/>
      <circle cx="${left-19}" cy="${y-3}" r="1.6" fill="#e6fff6"/>
    </g>
  </g>`;
}
