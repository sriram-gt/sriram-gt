// Use the level supplied by GitHub, independently of its seasonal colour palette.
const levels = ['NONE', 'FIRST_QUARTILE', 'SECOND_QUARTILE', 'THIRD_QUARTILE', 'FOURTH_QUARTILE'];
const query = `query Calendar($login: String!) {
  user(login: $login) {
    contributionsCollection {
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount contributionLevel } }
      }
    }
  }
}`;
export const dayMs = 86400000;
export const iso = timestamp => new Date(timestamp).toISOString().slice(0, 10);

export function stats(data) {
  const start = Date.parse(data.start), end = Date.parse(data.end);
  if (iso(start) !== data.start || iso(end) !== data.end ||
      (end-start)/dayMs < 360 || (end-start)/dayMs > 372)
    throw new Error('Expected a full year of calendar dates');
  const days = Object.keys(data.days);
  let total = 0;
  for (const key of days) {
    const [count, level] = data.days[key];
    if (key < data.start || key > data.end || iso(Date.parse(key)) !== key ||
        !Number.isSafeInteger(count) || count < 1 || !Number.isInteger(level) || level < 1 || level > 4)
      throw new Error('Invalid activity data: ' + key);
    total += count;
  }
  if (!['github','commits'].includes(data.source)) throw new Error('Invalid source');
  const label = data.source === 'github' ? 'contribution' : 'public commit';
  const summary = total + ' ' + label + (total === 1 ? '' : 's');
  const active = days.length + ' active day' + (days.length === 1 ? '' : 's');
  return { start, end, total, summary, active, alt: summary+' · '+active+' · '+data.start+' to '+data.end };
}

export function parseCalendar(response) {
  if (response.errors?.length) throw new Error('GitHub calendar query failed: '+response.errors[0].message);
  const calendar = response.data?.user?.contributionsCollection?.contributionCalendar;
  const entries = calendar?.weeks?.flatMap(w => w.contributionDays);
  if (!entries?.length) throw new Error('GitHub returned no calendar');
  const data = { source:'github', start:entries[0].date, end:entries.at(-1).date, days:{} };
  entries.forEach(({date,contributionCount:count,contributionLevel}, i)=>{
    const level = levels.indexOf(contributionLevel);
    if (date !== iso(Date.parse(data.start) + i * dayMs) || level < 0 ||
        !Number.isSafeInteger(count) || count < 0 || ((count === 0) !== (level === 0)))
      throw new Error('Missing or invalid calendar date: '+date);
    if (count > 0) data.days[date] = [count, level];
  });
  if (stats(data).total !== calendar.totalContributions)
    throw new Error('Calendar does not match the contribution total');
  return data;
}

export async function refresh(username, token=process.env.GH_TOKEN, request=fetch) {
  if (!token) throw new Error('Refresh requires GH_TOKEN. Use node scripts/build.mjs for offline builds.');
  const response = await request('https://api.github.com/graphql', {
    method:'POST', redirect:'error', signal:AbortSignal.timeout(30000),
    headers: { Authorization:'Bearer '+token, 'Content-Type':'application/json', 'User-Agent':'sriram-gt-profile' },
    body:JSON.stringify({query,variables:{login:username}})
  });
  if (!response.ok) throw new Error('GitHub calendar HTTP '+response.status);
  return parseCalendar(await response.json());
}
