// Conceptual three-mode binding model, not the WPF dependency property engine.
const modes=['OneWay','TwoWay','OneTime'];
export function initialBinding(mode='OneWay'){
  if(!modes.includes(mode))throw new RangeError('Unsupported binding mode');
  return {mode,source:'Ready',target:'Ready',notify:true};
}
export function bindingChange(state,action,value){
  switch(action){
    case 'mode':
      if(!modes.includes(value))throw new RangeError('Unsupported binding mode');
      return {...state,mode:value,target:state.source};
    case 'source':
      return {...state,source:value,target:state.notify&&state.mode!=='OneTime'?value:state.target};
    case 'target':
      return {...state,target:value,source:state.mode==='TwoWay'?value:state.source};
    case 'notify':
      return {...state,notify:Boolean(value)};
    case 'reset':
      return initialBinding(state.mode);
    default: throw new RangeError('Unsupported binding action');
  }
}
