// Wrap Markdown tables in a focusable scroll region while retaining native table semantics.
export default function wrapMarkdownTables() {
  return function transform(tree) {
    let tableNumber = 0;
    function visit(node) {
      if (!Array.isArray(node.children)) return;
      node.children = node.children.map(child => {
        if (child.type === 'element' && child.tagName === 'table') {
          tableNumber++;
          return {
            type: 'element',
            tagName: 'div',
            properties: {
              className: ['markdown-table-scroll'],
              tabIndex: 0,
              role: 'region',
              ariaLabel: '표 ' + tableNumber + ' (가로 스크롤 가능)'
            },
            children: [child]
          };
        }
        visit(child);
        return child;
      });
    }
    visit(tree);
  };
}
