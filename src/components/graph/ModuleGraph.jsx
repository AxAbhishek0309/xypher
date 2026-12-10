import { useMemo } from 'react';
import { moduleLayout, MODULE_CHILD } from '../../services/graphLayouts';
import { FlowCanvas, nodeState, edgeStyle } from './FlowCanvas';
export function ModuleGraph({graph,view,expanded,onToggle}){
 const layout=useMemo(()=>moduleLayout(graph,expanded),[graph,expanded,view.layoutVersion]);
 const folderStats=useMemo(()=>Object.fromEntries(layout.modules.map(m=>{const ids=new Set(m.files.map(f=>f.id));let inner=0,external=0;graph.edges.forEach(e=>{const a=ids.has(e.source),b=ids.has(e.target);if(a&&b)inner++;else if(a||b)external++});return [m.folder,{inner,external}]})),[layout,graph]);
 const nodes=useMemo(()=>layout.modules.flatMap(m=>{const ids=m.files.map(f=>f.id);const any=(k)=>ids.some(id=>nodeState(id,view)[k]);const dim=view.emphasis.nodes?!ids.some(id=>view.emphasis.nodes.has(id)):false;
  const group={id:m.id,type:'module',position:view.overrides[m.id]??m.position,width:m.width,height:m.height,hidden:ids.every(id=>view.hidden.has(id)),data:{folder:m.folder,expanded:m.expanded,count:m.files.length,onToggle,dim,cycle:any('cycle'),...folderStats[m.folder]}};
  const kids=m.children.map(c=>{const f=m.files.find(x=>x.id===c.id);return {id:c.id,type:'file',parentId:m.id,extent:'parent',position:view.overrides[c.id]??c.position,width:MODULE_CHILD.w,height:MODULE_CHILD.h,hidden:view.hidden.has(c.id),selected:c.id===view.selected,data:{label:f.label,category:f.category,compact:true,outgoing:graph.edges.filter(e=>e.source===f.id).length,...nodeState(c.id,view)}}});
  return [group,...kids]}),[layout,folderStats,view.overrides,view.hidden,view.selected,view.emphasis,onToggle,graph]);
 const edges=useMemo(()=>layout.edges.map(e=>({id:e.id,source:e.source,target:e.target,type:'smoothstep',label:e.count>1?String(e.count):undefined,labelStyle:{fontSize:9},...edgeStyle(e.id,view,{fileEdges:e.fileEdges})})),[layout,view.emphasis]);
 return <FlowCanvas nodes={nodes} edges={edges} view={view} onMove={view.onMove} fitKey={`module-${[...expanded].join('|')}-${view.layoutVersion}-${view.fitNonce}`} label="Module view"/>;
}
