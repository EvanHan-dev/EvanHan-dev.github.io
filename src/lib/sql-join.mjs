// Educational SQL equijoin model. NULL keys never match, duplicate keys produce every matching pair.
export const demoDevices=[{id:'D01',name:'AGV'},{id:'D02',name:'Stocker'},{id:'D03',name:'Conveyor'}];
export const demoStatuses=[{id:'D01',status:'Running'},{id:'D02',status:'Alarm'},{id:'D04',status:'Idle'}];
export const joinTypes=['INNER','LEFT','RIGHT','FULL OUTER'];
export function joinRows(left,right,type){
  if(!joinTypes.includes(type))throw new RangeError('Unsupported join');
  const output=[], matched=new Set();
  for(const d of left){
    let found=false;
    right.forEach((s,i)=>{
      if(d.id!=null&&s.id!=null&&d.id===s.id){
        output.push([d.id,s.id,d.name,s.status]);matched.add(i);found=true;
      }
    });
    if(!found&&(type==='LEFT'||type==='FULL OUTER'))output.push([d.id,null,d.name,null]);
  }
  if(type==='RIGHT'||type==='FULL OUTER'){
    right.forEach((s,i)=>{if(!matched.has(i))output.push([null,s.id,null,s.status]);});
  }
  return output;
}
