import { circuit, layout, backdrop } from './circuit.mjs';
import { lettering } from './lettering.mjs';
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
  const {start,end,summary,total,active,alt}=stats(data);
  const {first,weeks,rows,cols,w,h,top,sw,step,right,left,stride}=layout(data,small);
  const dateRange=dateLabel(start)+' – '+dateLabel(end);
  const t=lettering();
  const count=String(total);
  const title=summary.slice(count.length+1);
  const size=small?29:49;
  const x=small?15:28;
  const numWidth=Math.min(small?144:153,t.width(count,size,'index'));
  const parts=[
    backdrop(small),
    t.line(count,x,small?34:54,size,'#caffde',numWidth,'index'),
    t.line(title,small?x:x+numWidth+16,small?58:52,small?15:21,'#e1ece8',small?140:310-numWidth,'headline'),
    t.line(dateRange,w-t.width(dateRange,small?12:15.5)-x,small?45:46,small?12:15.5,'#d5eae2'),
    '<path d="M16 75 H'+(w-16)+'" stroke="#243c36"/>'
  ];
  parts.push(circuit(data,small,time));
  for(let row=0;row<rows;row++){
    const y=top+row*stride;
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
        parts.push(tile(x,y+dow*step,sw,level,key+' · '+count,t===end));
      }
    }
  }
  const bottom = h-20;
  parts.push(label(small?16:22,bottom,active,small?12:13));
  parts.push(label(right-117,bottom,'Less',12,'#a9b4bd','end'));
  for(let i=0;i<5;i++)parts.push(tile(right-108+i*14,bottom-10,11,i));
  parts.push(label(right,bottom,'More',12,'#a9b4bd','end'));
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" font-family="${font}">
<title>${alt}</title><defs>${t.defs()}</defs>
<rect x=".5" y=".5" width="${w-1}" height="${h-1}" rx="9" fill="#0a1115" stroke="#253832"/>
${parts.join('\n')}
</svg>\n`;
}
