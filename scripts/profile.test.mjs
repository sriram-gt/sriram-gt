import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dayMs, iso, stats, refresh, parseCalendar } from './activity.mjs';
import { waypoints, layout, lapSeconds } from './circuit.mjs';
import { chart } from './calendar.mjs';
import { validate, outputsFor } from './render.mjs';

const load = name=>JSON.parse(readFileSync(new URL(name,import.meta.url),'utf8'));
const profile = load('../profile.json'), marks=load('marks.json'), snapshot=load('../assets/activity.json');

function fixture() {
  const start=Date.parse('2023-10-01');
  const days=Array.from({length:366},(_,i)=>({
    date:iso(start+i*dayMs),contributionCount:i===151?7:0,contributionLevel:i===151?'FOURTH_QUARTILE':'NONE'
  }));
  const weeks=Array.from({length:53},(_,i)=>({contributionDays:days.slice(i*7,i*7+7)}));
  const calendar={totalContributions:7,weeks};
  return { calendar, reply:{data:{user:{contributionsCollection:{contributionCalendar:calendar}}}} };
}

test('GitHub levels survive parsing and a leap year is present',()=>{
  const data=parseCalendar(fixture().reply);
  assert.equal(data.source,'github');
  assert.deepEqual(data.days['2024-02-29'],[7,4]);
  assert.equal(stats(data).summary,'7 contributions');
  assert.equal(stats(data).active,'1 active day');
});

test('a partial result, gap or incorrect total cannot replace the snapshot',()=>{
  const a=fixture(), b=fixture(),c=fixture();
  a.calendar.weeks[4].contributionDays.splice(2,1);
  b.calendar.totalContributions=20;
  c.calendar.weeks.splice(4);
  for(const obj of [a.reply,b.reply,c.reply,{errors:[{message:'rate limited'}]}]) {
    assert.throws(()=>parseCalendar(obj));
  }
});

test('only the named user and calendar fields are queried',async()=>{
  const data=await refresh('example','test',async(url, options)=>{
    assert.equal(url,'https://api.github.com/graphql');
    assert.equal(options.method,'POST');
    const {query,variables}=JSON.parse(options.body);
    assert.deepEqual(variables,{login:'example'});
    assert.match(query,/contributionLevel/);
    return Response.json(fixture().reply);
  });
  assert.equal(stats(data).total,7);
  await assert.rejects(refresh('example',''),/GH_TOKEN/);
  await assert.rejects(refresh('example','test',async()=>new Response('',{status:403})),/403/);
});

test('each day appears once in both layouts, with no red accents',()=>{
  for(const data of [parseCalendar(fixture().reply),snapshot]) {
    for(const small of [false,true]) {
      const svg=chart(data,small);
      const dates=[...svg.matchAll(/<title>(\d{4}-\d\d-\d\d) ·/g)].map(m=>m[1]);
      const {start,end}=stats(data);
      assert.equal(dates.length,(end-start)/dayMs+1);
      dates.forEach((s,i)=>assert.equal(s,iso(start+i*dayMs)));
      for(const [,r,g] of svg.matchAll(/#([0-9a-f]{2})([0-9a-f]{2})[0-9a-f]{2}/gi))
        assert.ok(parseInt(r,16)<=parseInt(g,16));
    }
  }
});

test('commit-only snapshots are never labelled as GitHub contribution counts',()=>{
  const alt=stats({...snapshot,source:'commits'}).summary;
  assert.match(alt,/public commit/);
  assert.doesNotMatch(alt,/contributions/);
});

test('all project rows have accessible links, responsive graphics and motion controls',()=>{
  const files=outputsFor(profile,snapshot,marks);
  const md=files.get('README.md');
  for(const p of [...profile.projects,...profile.more]) {
    assert.ok(md.includes('https://github.com/'+profile.username+'/'+p.repo+'"'));
    for(const suffix of ['','-small']){
      const file='assets/projects/'+p.repo+suffix+'.svg';
      const svg=files.get(file);
      assert.ok(md.includes(file));
      assert.match(svg,/prefers-reduced-motion/);
      assert.doesNotMatch(svg,/NaN|undefined|Infinity|<script/);
    }
  }
  assert.ok(md.includes('src="./redline.gif"'));
});

test('project descriptions are escaped, unsafe paths and unknown symbols rejected',()=>{
  const config=structuredClone(profile);
  config.projects[0].title='A & B <C>';
  const files=outputsFor(config,snapshot,marks);
  assert.match(files.get('README.md'),/A &amp; B &lt;C&gt;/);
  config.projects[0].icon='unknown';
  assert.throws(()=>validate(config,marks));
  config.projects[0].icon='stacklens';
  config.projects[0].repo='../example';
  assert.throws(()=>validate(config,marks));
});

test('the animated circuit does not change daily intensity or calendar labels',()=>{
  for(const compact of [false,true]) {
    const frames=[0,1,4,lapSeconds].map(time=>chart(snapshot,compact,time));
    assert.equal(frames.at(-1),frames[0]);
    assert.notEqual(frames[1],frames[2]);
    const tiles=svg=>svg.match(/<rect [^>]+><title>[^<]+<\/title><\/rect>/g);
    assert.ok(tiles(frames[0]).length>=360);
    for(const frame of frames) assert.deepEqual(tiles(frame),tiles(frames[0]));
    const svg=chart(snapshot,compact);
    assert.match(svg,/prefers-reduced-motion:no-preference/);
    assert.ok(svg.includes("animation: trail0 "+lapSeconds+"s linear infinite"));
    assert.doesNotMatch(svg,/NaN|Infinity|undefined/);
  }
});

test('a newly active Sunday changes the path and the totals in a refresh',async()=>{
  const {calendar,reply}=fixture();
  const before=parseCalendar(reply);
  const day=calendar.weeks[10].contributionDays[0];
  day.contributionCount=1;
  day.contributionLevel='FIRST_QUARTILE';
  calendar.totalContributions++;
  const after=await refresh('dev','test',async()=>Response.json(reply));
  assert.equal(stats(after).total,stats(before).total+1);
  const files=outputsFor(profile,after,marks);
  for(const small of [false,true]) {
    assert.notDeepEqual(waypoints(before,small),waypoints(after,small));
    const name='assets/activity'+(small?'-small':'')+'.svg';
    assert.ok(files.get(name).includes(day.date+' · 1'));
    assert.ok(files.get(name).includes('8 contributions'));
  }
  // A later commit on the same day still updates the count and level.
  day.contributionCount=4;
  day.contributionLevel='THIRD_QUARTILE';
  calendar.totalContributions+=3;
  const later=parseCalendar(reply);
  assert.deepEqual(later.days[day.date],[4,3]);
  assert.notEqual(chart(later),chart(after));
});

test('the lap runs between tiles and encloses all active days on each screen size',()=>{
  const start=Date.parse(snapshot.start);
  const full={...snapshot,days:{}};
  for(let timestamp=start;timestamp<=Date.parse(snapshot.end);timestamp+=dayMs)
    full.days[iso(timestamp)]=[1,1];
  for(const data of [snapshot,{...snapshot,days:{}},full,parseCalendar(fixture().reply)]){
    for(const small of [false,true]){
      const pts=waypoints(data,small);
      const {first,cols,step,sw,left,top,stride}=layout(data,small);
      const margin=(step-sw)/2;
      for(let timestamp=Date.parse(data.start);timestamp<=Date.parse(data.end);timestamp+=dayMs){
        const idx=(timestamp-first)/dayMs;
        const week=Math.floor(idx/7);
        const x=left+(week%cols)*step+sw/2;
        const y=top+Math.floor(week/cols)*stride+(idx%7)*step+sw/2;
        let crossings=0;
        for(let j=0;j<pts.length;j++){
          const [u,v]=pts[j], [a,b]=pts.at(j-1);
          assert.ok((u===a)!==(v===b));
          const dx=Math.max(Math.min(u,a)-x,0,x-Math.max(u,a));
          const dy=Math.max(Math.min(v,b)-y,0,y-Math.max(v,b));
          assert.ok(Math.max(dx,dy)>=sw/2+margin-1e-6);
          if((v>y)!==(b>y) && u>x)crossings++;
        }
        if(data.days[iso(timestamp)])assert.equal(crossings%2,1);
      }
    }
  }
});

test('both calendar URLs change with the SVGs, even for a same-day contribution',()=>{
  const {calendar,reply}=fixture();
  const urls=()=>{
    const files=outputsFor(profile,parseCalendar(reply),marks);
    const links=files.get('README.md').match(/https:\/\/raw\.githubusercontent\.com\/sriram-gt\/sriram-gt\/main\/assets\/activity(?:-small)?\.svg\?v=[a-f0-9]{16}/g);
    assert.equal(links?.length,2);
    return links;
  };
  const before=urls();
  assert.deepEqual(urls(),before);
  calendar.weeks.flatMap(w=>w.contributionDays).find(day=>day.contributionCount>0).contributionCount++;
  calendar.totalContributions++;
  const after=urls();
  for(const url of after)assert.ok(!before.includes(url));
});
