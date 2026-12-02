import test from 'node:test';
import assert from 'node:assert/strict';
import wrapMarkdownTables from '../scripts/rehype-table-scroll.mjs';

const element = (tagName, children=[]) => ({type:'element',tagName,properties:{},children});

test('wraps every Markdown table without changing its contents or semantics', () => {
  const first=element('table',[element('thead',[element('tr',[element('th')])]),element('tbody')]);
  const second=element('table',[element('tbody')]);
  const paragraph=element('p');
  const tree={type:'root',children:[paragraph,first,element('blockquote',[second])]};
  wrapMarkdownTables()(tree);
  assert.equal(tree.children[0],paragraph);
  const wrappers=[tree.children[1],tree.children[2].children[0]];
  for(const [i,wrapper] of wrappers.entries()){
    assert.equal(wrapper.tagName,'div');
    assert.deepEqual(wrapper.properties.className,['markdown-table-scroll']);
    assert.equal(wrapper.properties.tabIndex,0);
    assert.equal(wrapper.properties.role,'region');
    assert.equal(wrapper.children[0],[first,second][i]);
  }
  assert.equal(first.children[0].tagName,'thead');
  assert.equal(first.children[0].children[0].children[0].tagName,'th');
  assert.notEqual(wrappers[0].properties.ariaLabel,wrappers[1].properties.ariaLabel);
});
