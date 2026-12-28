import { scan, layout } from './circuit.mjs';

import {stats, dayMs, iso} from './activity.mjs';

// Sunday starts the week. Omit days outside the requested range.
const scale = ['#1c252e','#104631','#16744e','#20a46b','#54d895'];
const font = 'Arial, Helvetica, sans-serif';
function dateLabel(t, short=false) {
  const options = { month:'short', timeZone:'UTC' };
  if(!short) Object.assign(options,{day:'numeric', year:'numeric'});
  return new Date(t).toLocaleDateString('en-US',options);
}
function label(x,y,text,size=13,color='#aab6c0',anchor='start') {
  return `<text x="${x}" y="${y}" fill="${color}" text-anchor="${anchor}" font-size="${size}">${text}</text>`;
}
function tile(x,y,size,level,title='',last=false) {
  const outline=last?' stroke="#9be4bc" stroke-width="1.2"':'';
  return `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="2.8" fill="${scale[level]}"${outline}>${title?'<title>'+title+'</title>':''}</rect>`;
}
export function chart(data, small=false, time=null) {
  const {start,end}=stats(data);
  const geo=layout(data,small);
  const {first,weeks,rows,cols,w,h,top,sw,step,right,left,stride}=geo;
  const dateRange=dateLabel(start)+' – '+dateLabel(end);
  const parts=[
    label(small?15:22,29,'Past year',15,'#dbe8e5'),
    label(right,29,dateRange,small?11:13,'#a4b4b6','end'),
    '<defs><linearGradient id="afterglow"><stop stop-color="#befcea" stop-opacity="0"/><stop offset=".78" stop-color="#b0fce6" stop-opacity=".28"/><stop offset="1" stop-color="#effff9" stop-opacity=".76"/></linearGradient>',
    '<linearGradient id="haze"><stop stop-color="#ceffed" stop-opacity="0"/><stop offset=".5" stop-color="#ceffed" stop-opacity=".16"/><stop offset="1" stop-color="#ceffed" stop-opacity="0"/></linearGradient></defs>',
    '<style>@keyframes travel{from{transform:translateX(0)}to{transform:translateX('+((right-left+124)*rows)+'px)}}</style>'
  ];
  for(let row=0;row<rows;row++){
    const y=top+row*stride;
    const lit=[];
    for(const [i,day] of [[1,'Mon'],[3,'Wed'],[5,'Fri']])
      parts.push(label(left-12,y+i*step+10,day,12,'#a9b4bd','end'));
    let labelled=-4,prevMonth=null;
    const rowCols=Math.min(cols,weeks-row*cols);
    for(let i=0;i<rowCols;i++){
      const sunday=first+(i+row*cols)*dayMs*7;
      const month=dateLabel(Math.max(sunday,start),true);
      const x=left+i*step;
      if(month!==prevMonth && i-labelled>=3 && rowCols-i>=2 &&
         (i>0 || new Date(Math.max(start,sunday)).getUTCDate()<17)){
        parts.push(label(x,y-11,month,13));
        labelled=i;
      }
      prevMonth=month;
      for(let dow=0;dow<7;dow++){
        const t=sunday+dow*dayMs;
        if(t<start || t>end)continue;
        const key=iso(t), [count,level]=data.days[key]??[0,0];
        if(level)lit.push('<rect x="'+x+'" y="'+(y+dow*step)+'" width="'+sw+'" height="'+sw+'" rx="2.8"/>');
        parts.push(tile(x,y+dow*step,sw,level,key+' · '+count,t===end));
      }
    }
    parts.push(scan(geo,row,lit,time));
  }
  const bottom = h-20;
  parts.push(label(small?16:22,bottom,'GitHub calendar ↗',small?12:13));
  parts.push(label(right-117,bottom,'Less',12,'#a9b4bd','end'));
  for(let i=0;i<5;i++)parts.push(tile(right-108+i*14,bottom-10,11,i));
  parts.push(label(right,bottom,'More',12,'#a9b4bd','end'));
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" font-family="${font}">
<title>Contribution history · ${dateRange}</title>
<rect x=".5" y=".5" width="${w-1}" height="${h-1}" rx="9" fill="#0a1115" stroke="#253832"/>
${parts.join('\n')}
</svg>\n`;
}
