import {mark} from './symbols.mjs';
import {lettering,xml} from './lettering.mjs';

function sheet(w,h,title,type,body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img">
<title>${xml(title)}</title><defs>${type.defs()}</defs>
<rect width="${w}" height="${h}" fill="#070809"/>
${body}
</svg>\n`;
}

export function heading(label,small=false) {
  const t=lettering();
  const w=small?408:860, h=small?46:60, size=small?20:25;
  const x=small?16:27, mid=h/2+1;
  const start=x+t.width(label,size,'headline')+20;
  const title=t.line(label,x,small?31:40,size,'#f2f5f7',w-90,'headline');
  return sheet(w,h,label,t,title+`
<path d="M${start} ${mid} H${w-x-42}" stroke="#303539"/>
<g transform="translate(${w-x-26} ${mid-5})" fill="#606b73">
  <path d="M0 10L5 0h5L5 10Z" opacity=".45"/><path d="M8 10L13 0h5l-5 10Z" opacity=".7"/><path d="M16 10L21 0h5l-5 10Z"/>
</g>`);
}

export function projectSvg(item,index,small=false,time=null) {
  const t=lettering();
  const w=small?408:860, x=small?58:120;
  const size=small?15.5:18;
  const space=small?276:588;
  const lines=t.wrap(item.description,size,space);
  const h=(small?110:156)+(lines.length-1)*(small?20:24);
  const body=lines.map((s,i)=>t.line(s,x,small?59+i*20:92+i*24,size,'#c6cbd1',space)).join('\n');
  const detailSize=Math.min(small?11.5:14,(space-6)/(.68*item.tech.length));
  const counter=t.line(String(index+1).padStart(2,'0'),small?14:25,small?37:h/2+21,small?30:61,'#58616b',small?35:73,'index');
  const label=t.line(item.title,x,small?34:57,small?23:34,'#f3f5f7',space,'headline');
  return sheet(w,h,item.title+' — '+item.description,t,`
<path d="M${small?16:28} ${h-.5}H${w-(small?16:28)}" stroke="#222629"/>
${counter}
${label}
${body}
<text x="${x}" y="${h-(small?20:30)}" font-family="ui-monospace,Consolas,'Liberation Mono',monospace" font-size="${detailSize}" letter-spacing=".25" fill="#98a1ab">${xml(item.tech)}</text>
<g transform="translate(${small?346:744} ${h/2-(small?23:38)}) scale(${small?1:1.65})">${mark(item.icon,time)}</g>`);
}
