import {readFileSync} from 'node:fs';

const roles=['headline','body','index'];
const faces = Object.fromEntries(roles.map(role => [
  role, JSON.parse(readFileSync(new URL('./type/'+role+'.json', import.meta.url)))
]));
export const xml = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');

// Outlines keep the letterforms consistent when an SVG is loaded as a GitHub image.
export function lettering() {
  const paths = new Map();

  function shape(text, role) {
    const {glyphs, kern, units} = faces[role];
    const chars=Array.from(text);
    let advance=0;
    const letters=chars.map((c,i)=>{
      const left=advance;
      const gap = role==='headline' ? -25 : 0;
      advance+=(glyphs[c]?.[0] ?? units*.6)+(kern[c+chars[i+1]] ?? 0)+gap;
      return {id:role+c.codePointAt(0),left,path:glyphs[c]?.[1]};
    });
    return {letters, advance, units};
  }

  function width(text,size,role='body') {
    const {advance,units}=shape(text,role);
    return size*advance/units;
  }

  function line(text,x,y,size,color,limit=Infinity,role='body') {
    const {letters,advance,units}=shape(text,role);
    const k=Math.min(size/units,limit/advance);
    if (letters.some(g=>g.path===undefined)) {
      return `<text x="${x}" y="${y}" font-family="Arial,sans-serif" font-size="${k*units}" fill="${color}">${xml(text)}</text>`;
    }
    const uses=letters.map(({id,path,left})=>{
      if(!path)return '';
      paths.set(id,`<path id="${id}" d="${path}"/>`);
      return `<use xlink:href="#${id}" x="${left}"/>`;
    });
    return `<g transform="translate(${x} ${y}) scale(${k} ${-k})" fill="${color}">${uses.join('')}</g>`;
  }

  function wrap(s,size,limit) {
    const lines=[''];
    for(const word of s.split(/\s+/)) {
      const test=(lines.at(-1)+' '+word).trim();
      if (lines.at(-1) && width(test,size)>limit) lines.push(word);
      else lines[lines.length-1]=test;
    }
    return lines;
  }
  return {line,wrap,width,defs:()=>Array.from(paths.values()).join('\n')};
}
