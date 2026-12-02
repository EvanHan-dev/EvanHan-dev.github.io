// Count unique non-merge commits reachable from the deployed revision per KST author date.
const DAY=86400000;
export function koreaDay(date){
  const parsed=new Date(date);
  if(!Number.isFinite(parsed.getTime()))throw new Error('Invalid activity date');
  return new Date(parsed.getTime()+9*3600000).toISOString().slice(0,10);
}
export function parseActivity(log){
  const days=new Map(),seen=new Set();
  for(const line of log.split(/\r?\n/)){
    if(!line.trim())continue;
    const [sha,timestamp,...extra]=line.trim().split('\t');
    if(!/^[0-9a-f]{40}(?:[0-9a-f]{24})?$/.test(sha)||!timestamp||extra.length)throw new Error('Invalid commit activity record');
    if(seen.has(sha))continue;
    const day=koreaDay(timestamp);
    seen.add(sha);
    days.set(day,(days.get(day)??0)+1);
  }
  return Object.fromEntries(days);
}
export function calendarActivity(counts,today){
  const year=Number(today.slice(0,4));
  const start=Date.UTC(year,0,1),end=Date.UTC(year+1,0,1);
  const offset=new Date(start).getUTCDay();
  const weeks=Array.from({length:Math.ceil(((end-start)/DAY+offset)/7)},(_,index)=>({index,count:0,cumulative:0,days:[]}));
  const months=[];
  let total=0,activeDays=0;
  for(let t=start;t<end;t+=DAY){
    const date=new Date(t).toISOString().slice(0,10),index=(t-start)/DAY+offset,week=Math.floor(index/7);
    const future=date>today,count=future?0:(counts[date]??0);
    if(date.endsWith('-01'))months.push({month:Number(date.slice(5,7)),week});
    weeks[week].days.push({date,week,row:index%7,count,future});
    weeks[week].count+=count;total+=count;if(count>0)activeDays++;
  }
  let cumulative=0;
  for(const week of weeks){cumulative+=week.count;week.cumulative=cumulative;week.future=week.days.every(d=>d.future);}
  return {year,weeks,months,total,activeDays};
}
export function activityLevel(count){return count===0?0:count===1?1:count<=3?2:count<=7?3:4;}
