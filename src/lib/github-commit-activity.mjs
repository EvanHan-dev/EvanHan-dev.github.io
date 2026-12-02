// Server-side GitHub GraphQL. Only dates and counts are returned to the public site.
const query = `query CommitActivity($login:String!,$from:DateTime!,$to:DateTime!) {
  user(login:$login) {
    contributionsCollection(from:$from,to:$to) {
      totalCommitContributions
      totalRepositoriesWithContributedCommits
      restrictedContributionsCount
      commitContributionsByRepository(maxRepositories:100) {
        repository { isPrivate }
        contributions(first:100) {
          pageInfo { hasNextPage }
          nodes { occurredAt commitCount }
        }
      }
    }
  }
}`;
const DAY=86400000;
export function aggregateCollection(collection,includePrivate=false){
  if(!collection || !Array.isArray(collection.commitContributionsByRepository))throw Error('Invalid contribution response');
  const repos=collection.commitContributionsByRepository;
  if(repos.length!==collection.totalRepositoriesWithContributedCommits || repos.some(r=>r.contributions.pageInfo.hasNextPage))return null;
  const counts={};let total=0;
  for(const repo of repos){
    for(const node of repo.contributions.nodes){
      const day=node.occurredAt.slice(0,10),n=node.commitCount;
      if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||!Number.isSafeInteger(n)||n<0)throw Error('Invalid daily contribution');
      total+=n;
      if(includePrivate||repo.repository.isPrivate===false)counts[day]=(counts[day]??0)+n;
    }
  }
  if(total!==collection.totalCommitContributions)return null;
  return {counts,restricted:collection.restrictedContributionsCount>0};
}
export async function fetchCommitActivity({login,today,token,includePrivate=false,request=fetch}){
  if(!token)throw Error('GitHub activity token unavailable');
  const year=Number(today.slice(0,4)),counts={};let restricted=false;
  async function range(start,end){
    const from=new Date(start).toISOString(),to=new Date(end-1).toISOString();
    const response=await request('https://api.github.com/graphql',{
      method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json','User-Agent':'EVAN-Developers-Activity'},
      body:JSON.stringify({query,variables:{login,from,to}}),signal:AbortSignal.timeout(20000)
    });
    if(!response.ok)throw Error('GitHub activity HTTP '+response.status);
    const body=await response.json();
    if(body.errors?.length||!body.data?.user)throw Error('GitHub contribution query unavailable');
    const result=aggregateCollection(body.data.user.contributionsCollection,includePrivate);
    if(!result){
      if(end-start<=DAY)throw Error('Contribution result exceeds complete-query limits');
      const mid=start+Math.floor((end-start)/DAY/2)*DAY;
      await range(start,mid);await range(mid,end);return;
    }
    restricted ||= result.restricted;
    for(const [day,n] of Object.entries(result.counts)){
      // GitHub reports contribution dates; use them without shifting daily totals.
      if(day>=from.slice(0,10)&&day<=to.slice(0,10)&&day<=today)counts[day]=(counts[day]??0)+n;
      else throw Error('Contribution day outside requested range');
    }
  }
  const endOfToday=Date.parse(today+'T00:00:00Z')+DAY;
  for(let month=0;month<12;month++){
    const start=Date.UTC(year,month,1);
    if(start>=endOfToday)break;
    await range(start,Math.min(Date.UTC(year,month+1,1),endOfToday));
  }
  return {counts,restricted,scope:includePrivate?'accessible':'public'};
}
