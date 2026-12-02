import test from 'node:test';
import assert from 'node:assert/strict';
import {aggregateCollection,fetchCommitActivity} from '../src/lib/github-commit-activity.mjs';
const repo=(isPrivate,n)=>({repository:{isPrivate},contributions:{pageInfo:{hasNextPage:false},nodes:[{occurredAt:'2026-01-01T00:00:00Z',commitCount:n}]}});
const collection={totalCommitContributions:7,totalRepositoriesWithContributedCommits:3,restrictedContributionsCount:2,commitContributionsByRepository:[repo(false,2),repo(false,3),repo(true,2)]};
test('combines multiple repositories and excludes private data by default',()=>{
  assert.deepEqual(aggregateCollection(collection),{counts:{'2026-01-01':5},restricted:true});
  assert.deepEqual(aggregateCollection(collection,true),{counts:{'2026-01-01':7},restricted:true});
  assert.equal(aggregateCollection({...collection,totalCommitContributions:8}),null);
  assert.equal(aggregateCollection({...collection,totalRepositoriesWithContributedCommits:4}),null);
});
test('queries account commit contributions and returns aggregate only',async()=>{
  const result=await fetchCommitActivity({login:'test-user',today:'2026-01-02',token:'test',request:async(url,options)=>{
    const {query,variables}=JSON.parse(options.body);
    assert.equal(url,'https://api.github.com/graphql');assert.equal(variables.login,'test-user');
    assert.match(query,/commitContributionsByRepository/);assert.doesNotMatch(query,/pullRequestContributions|issueContributions/);
    return {ok:true,json:async()=>({data:{user:{contributionsCollection:collection}}})};
  }});
  assert.deepEqual(result,{counts:{'2026-01-01':5},restricted:true,scope:'public'});
});
test('does not turn permission errors into zero activity',async()=>{
  await assert.rejects(fetchCommitActivity({login:'x',today:'2026-01-01',token:'test',request:async()=>({ok:false,status:403})}),/403/);
});
