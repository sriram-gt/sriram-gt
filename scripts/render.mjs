import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';


import { projectSvg, heading } from './projects.mjs';
import { chart } from './calendar.mjs';

import { symbols } from './symbols.mjs';

const escape = text => String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;');

export function validate(config, marks) {
  assert(/^[A-Za-z0-9][A-Za-z0-9-]*$/.test(config.username), 'Invalid GitHub username');
  assert(config.projects.length && config.stack.length, 'Projects and stack must not be empty');
  const used = new Set();
  for (const project of [...config.projects, ...config.more]) {
    assert(/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(project.repo), 'Invalid repository name');
    assert(symbols.includes(project.icon), 'Invalid motion asset name');
    assert(!used.has(project.repo.toLowerCase()), 'Duplicate project');
    used.add(project.repo.toLowerCase());
    assert(project.title.trim() && project.description.trim() && project.tech.trim(), 'Missing project text');
  }
  for (const name of config.stack) assert(Object.hasOwn(marks, name), 'Unknown icon: ' + name);
}

// Each mark is independent, so the row can wrap at narrow screen widths.
export function toolSvg({ label, path }, index) {
  const delay = (3.4 + index * 0.31).toFixed(2);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="94" height="72" viewBox="0 0 94 72">
<title>${escape(label)}</title>
<style>
  .mark { fill: #939daa }
  text { fill: #aeb6c1 }
  .shine { opacity: 0 }
  @media (prefers-color-scheme: light) {
    .mark { fill: #4d5664 }
    text { fill: #434c58 }
  }
  @media (prefers-reduced-motion: no-preference) {
    .shine { animation: glint 12s ${delay}s linear infinite }
    @keyframes glint {
      0% { opacity: 0; transform: translateX(-35px) }
      2% { opacity: .75 }
      8% { opacity: .75 }
      10%,100% { opacity: 0; transform: translateX(35px) }
    }
  }
</style>
<defs>
  <linearGradient id="light">
    <stop stop-color="#fff" stop-opacity="0"/>
    <stop offset=".5" stop-color="#fff" stop-opacity=".85"/>
    <stop offset="1" stop-color="#fff" stop-opacity="0"/>
  </linearGradient>
  <clipPath id="cut"><path d="${path}"/></clipPath>
</defs>
<g transform="translate(31 7) scale(1.333333)">
  <path class="mark" d="${path}"/>
  <g clip-path="url(#cut)">
    <g class="shine">
      <path d="M10 0h13L14 24H1Z" fill="url(#light)"/>
    </g>
  </g>
</g>
<text x="47" y="61" font-family="Arial, sans-serif" font-size="14" text-anchor="middle">${escape(label)}</text>
</svg>\n`;
}

export function readme(config, data, marks, grids = [chart(data),chart(data,true)]) {
  // Give the calendar a fresh URL only when its rendered SVGs change.
  const version = createHash('sha256').update(grids[0]).update(grids[1]).digest('hex').slice(0,16);
  const calendar = 'https://raw.githubusercontent.com/'+config.username+'/'+config.username+'/main/assets/activity';
  const owner = 'https://github.com/' + config.username;
  function responsive(file,alt) {
    const url = suffix => file === 'activity'
      ? calendar+suffix+'.svg?v='+version
      : './assets/'+file+suffix+'.svg';
    return `<picture><source media="(max-width: 620px)" srcset="${url('-small')}"><img src="${url('')}" width="100%" alt="${escape(alt)}"></picture>`;
  }
  function row(item) {
    const name = item.title+' — '+item.description+' '+item.tech;
    return `<a href="${owner}/${item.repo}">${responsive('projects/'+item.repo,name)}</a>`;
  }
  const extra = config.more.length ? `
<details>
<summary>More projects</summary>

<p>
${config.more.map(row).join('<br>\n')}
</p>

</details>
` : '';
  const tools=config.stack.map(name =>
    `<img src="./assets/stack/${name}.svg" width="94" height="72" alt="${escape(marks[name].label)}">`
  ).join('\n');
  return `<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="./redline.png">
  <img src="./redline.gif" width="100%" alt="${escape(config.bannerAlt)}">
</picture>

<p>
${responsive('projects-heading','Projects')}<br>
${config.projects.map(row).join('<br>\n')}
</p>
${extra}
<p>${responsive('tools-heading','Tools')}</p>

<p align="center">
${tools}
</p>

<p>
${responsive('contributions-heading','Contributions')}<br>
<a href="${owner}#year-list-container">${responsive('activity','Contribution history · Open the GitHub calendar')}</a>
</p>

[All repositories](${owner}?tab=repositories)
`;
}

export function outputsFor(config,data,marks) {
  validate(config,marks);
  const grids = [chart(data), chart(data,true)];
  const outputs=new Map([
    ['assets/activity.json',JSON.stringify(data,null,2)+'\n'],
    ['README.md',readme(config,data,marks,grids)]
  ]);
  for(const compact of [false,true]) {
    const suffix=(compact?'-small':'')+'.svg';
    for(const word of ['Projects','Tools','Contributions'])
      outputs.set('assets/'+word.toLowerCase()+'-heading'+suffix,heading(word,compact));
    outputs.set('assets/activity'+suffix,grids[Number(compact)]);
    [...config.projects,...config.more].forEach((item,i)=>{
      outputs.set('assets/projects/'+item.repo+suffix,projectSvg(item,i,compact));
    });
  }
  config.stack.forEach((name,i)=>outputs.set('assets/stack/'+name+'.svg',toolSvg(marks[name],i)));
  return outputs;
}
