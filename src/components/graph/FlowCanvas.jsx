import { memo, useCallback, useEffect } from 'react';
import { ReactFlow, Background, Controls, MiniMap, Handle, Position, MarkerType, useReactFlow } from '@xyflow/react';
import { FileCode2, Box, Braces, Settings2, Layers, GitBranch, ChevronDown, ChevronRight, Folder } from 'lucide-react';
export const categoryIcons={entry:FileCode2,component:Box,page:Layers,service:Braces,utility:GitBranch,configuration:Settings2};
const FileNode=memo(function FileNode({data}){const Icon=categoryIcons[data.category]||FileCode2;return <div className={`file-node ${data.category} ${data.selected?'selected':''} ${data.dim?'dim':''} ${data.cycle?'cycle':''} ${data.compact?'compact':''}`} data-testid={`node-${data.label}`}><Handle type="target" position={data.vertical?Position.Top:Position.Left}/><div className="node-title"><Icon/><span>{data.label}</span><span className="node-count" title="Outgoing imports">{data.outgoing}</span></div>{!data.compact&&<div className="node-folder">{data.folder}</div>}<Handle type="source" position={data.vertical?Position.Bottom:Position.Right}/></div>});
const DotNode=memo(function DotNode({data}){return <div className={`dot-node ${data.category} ${data.selected?'selected':''} ${data.dim?'dim':''} ${data.cycle?'cycle':''}`} style={{width:data.size,height:data.size}} data-testid={`node-${data.label}`}><Handle type="target" position={Position.Top} className="center-handle"/><Handle type="source" position={Position.Bottom} className="center-handle"/><span className="dot-label">{data.label}</span></div>});
const ModuleNode=memo(function ModuleNode({data}){return <div className={`module-node ${data.expanded?'expanded':''} ${data.dim?'dim':''} ${data.cycle?'cycle':''}`}><Handle type="target" position={Position.Left}/><button type="button" className="module-head nodrag" onClick={()=>data.onToggle(data.folder)} aria-label={`${data.expanded?'Collapse':'Expand'} ${data.folder}`}>{data.expanded?<ChevronDown size={13}/>:<ChevronRight size={13}/>}<Folder size={13}/><span>{data.folder}</span><span className="node-count">{data.count} files</span></button>{!data.expanded&&<div className="node-folder">{data.inner} internal · {data.external} cross-module imports</div>}<Handle type="source" position={Position.Right}/></div>});
const nodeTypes={file:FileNode,dot:DotNode,module:ModuleNode};
/** Visual state for one file, derived from the shared emphasis — never affects position. */
export function nodeState(id,view){return {selected:id===view.selected,dim:view.emphasis.nodes?!view.emphasis.nodes.has(id):false,cycle:view.emphasis.cycleNodes.has(id)}}
export function edgeStyle(id,view,{fileEdges}={}){
 const ids=fileEdges??[id];const cycle=ids.some(i=>view.emphasis.cycleEdges.has(i));const inc=ids.some(i=>view.emphasis.incoming.has(i));const outg=ids.some(i=>view.emphasis.outgoing.has(i));
 const color=cycle?'var(--destructive)':inc?'var(--service)':outg?'var(--success)':'var(--muted-foreground)';const strong=cycle||inc||outg;
 return {animated:cycle,markerEnd:{type:MarkerType.ArrowClosed,width:14,height:14,color},style:{stroke:color,strokeWidth:strong?1.8:1,opacity:view.emphasis.nodes&&!strong?.15:.7},zIndex:strong?1:0};
}
export function FlowCanvas({nodes,edges,view,onMove,fitKey,label}){
 const {fitView}=useReactFlow();
 // Fit only when the layout itself changes (mode, data, reset) — never on selection.
 useEffect(()=>{const t=setTimeout(()=>fitView({padding:.14,duration:250}),60);return ()=>clearTimeout(t)},[fitKey,fitView]);
 const onNodesChange=useCallback(changes=>{changes.forEach(c=>{if(c.type==='position'&&c.position)onMove(c.id,c.position)})},[onMove]);
 const onNodeClick=useCallback((_,n)=>{if(n.type!=='module')view.onSelect(n.id)},[view.onSelect]);
 return <div className="graph-stage" aria-label={label}><ReactFlow nodes={nodes} edges={edges} nodeTypes={nodeTypes} onNodesChange={onNodesChange} onNodeClick={onNodeClick} onPaneClick={view.onClear} nodesConnectable={false} minZoom={.1} maxZoom={2} proOptions={{hideAttribution:true}}><Background gap={20} size={1} color="var(--graph-dot)"/><Controls showInteractive={false}/>{view.minimap&&<MiniMap pannable zoomable nodeColor="var(--primary)"/>}</ReactFlow></div>;
}
