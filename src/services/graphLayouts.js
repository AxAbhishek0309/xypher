// Deterministic layout calculations. Same graph + options always returns the same positions.
import dagre from '@dagrejs/dagre';
import { degreeMap, folderOf } from './graphModel';
export const NODE_W=190, NODE_H=64;
export function hierarchicalLayout(graph,direction='LR'){
 const g=new dagre.graphlib.Graph();g.setDefaultEdgeLabel(()=>({}));g.setGraph({rankdir:direction,nodesep:34,ranksep:90});
 graph.nodes.forEach(n=>g.setNode(n.id,{width:NODE_W,height:NODE_H}));graph.edges.forEach(e=>g.setEdge(e.source,e.target));dagre.layout(g);
 return Object.fromEntries(graph.nodes.map(n=>{const p=g.node(n.id);return [n.id,{x:p.x-NODE_W/2,y:p.y-NODE_H/2}]}));
}
export const networkSize=(degree)=>28+Math.min(degree,12)*5;
/** Fruchterman–Reingold with a fixed seed layout (circle) and fixed iteration count — no randomness. */
export function forceLayout(graph,{iterations=400,k=150}={}){
 const n=graph.nodes.length;if(!n)return {};
 const deg=degreeMap(graph);const pos=graph.nodes.map((node,i)=>{const a=(2*Math.PI*i)/n;const r=k*Math.sqrt(n)/2;return {id:node.id,x:Math.cos(a)*r,y:Math.sin(a)*r}});
 const at=new Map(pos.map((p,i)=>[p.id,i]));let t=k*2;
 for(let it=0;it<iterations;it++){
  const disp=pos.map(()=>({x:0,y:0}));
  for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){let dx=pos[i].x-pos[j].x,dy=pos[i].y-pos[j].y;let d=Math.hypot(dx,dy)||0.01;const f=(k*k)/d;dx/=d;dy/=d;disp[i].x+=dx*f;disp[i].y+=dy*f;disp[j].x-=dx*f;disp[j].y-=dy*f}
  graph.edges.forEach(e=>{const i=at.get(e.source),j=at.get(e.target);if(i===undefined||j===undefined||i===j)return;let dx=pos[i].x-pos[j].x,dy=pos[i].y-pos[j].y;const d=Math.hypot(dx,dy)||0.01;const f=(d*d)/k;dx/=d;dy/=d;disp[i].x-=dx*f;disp[i].y-=dy*f;disp[j].x+=dx*f;disp[j].y+=dy*f});
  pos.forEach((p,i)=>{disp[i].x-=p.x*0.02;disp[i].y-=p.y*0.02;const d=Math.hypot(disp[i].x,disp[i].y)||0.01;const m=Math.min(d,t);p.x+=disp[i].x/d*m;p.y+=disp[i].y/d*m});
  t=Math.max(t*0.985,1);
 }
 return Object.fromEntries(pos.map(p=>{const s=networkSize(deg.get(p.id)??0);return [p.id,{x:Math.round(p.x-s/2),y:Math.round(p.y-s/2)}]}));
}
/** Breadth-first rings around a root (connections in either direction). Unreachable files sit on an outer ring. */
export function radialLayout(graph,rootId,{ring=260}={}){
 const adj=new Map(graph.nodes.map(n=>[n.id,[]]));graph.edges.forEach(e=>{adj.get(e.source)?.push(e.target);adj.get(e.target)?.push(e.source)});
 const root=adj.has(rootId)?rootId:graph.nodes[0]?.id;if(!root)return {positions:{},levels:{}};
 const level=new Map([[root,0]]),parent=new Map(),queue=[root];
 while(queue.length){const v=queue.shift();for(const w of adj.get(v)??[])if(!level.has(w)){level.set(w,level.get(v)+1);parent.set(w,v);queue.push(w)}}
 const max=Math.max(...level.values());graph.nodes.forEach(n=>{if(!level.has(n.id))level.set(n.id,max+1)});
 const angle=new Map([[root,0]]);const positions={[root]:{x:-NODE_W/2,y:-NODE_H/2}};const order=new Map(graph.nodes.map((n,i)=>[n.id,i]));
 for(let l=1;l<=max+1;l++){
  const ring_=graph.nodes.map(n=>n.id).filter(id=>level.get(id)===l).sort((a,b)=>((angle.get(parent.get(a))??0)-(angle.get(parent.get(b))??0))||(order.get(a)-order.get(b)));
  const r=l*ring*Math.max(1,ring_.length/(10*l));
  ring_.forEach((id,i)=>{const a=(2*Math.PI*i)/ring_.length-Math.PI/2;angle.set(id,a);positions[id]={x:Math.round(Math.cos(a)*r-NODE_W/2),y:Math.round(Math.sin(a)*r-NODE_H/2)}});
 }
 return {positions,levels:Object.fromEntries(level)};
}
export const MODULE_CHILD={w:180,h:46,gap:10,pad:14,head:46};
/** Folder groups laid out hierarchically; expanded groups contain their files in a grid. */
export function moduleLayout(graph,expanded){
 const groups=[];const byFolder=new Map();
 graph.nodes.forEach(n=>{const f=folderOf(n);if(!byFolder.has(f)){byFolder.set(f,[]);groups.push(f)}byFolder.get(f).push(n)});
 const size=(f)=>{if(!expanded.has(f))return {w:210,h:74};const c=byFolder.get(f).length,cols=Math.min(2,c),rows=Math.ceil(c/cols);return {w:MODULE_CHILD.pad*2+cols*MODULE_CHILD.w+(cols-1)*MODULE_CHILD.gap,h:MODULE_CHILD.head+rows*(MODULE_CHILD.h+MODULE_CHILD.gap)+MODULE_CHILD.pad-MODULE_CHILD.gap}};
 const folderOfId=new Map(graph.nodes.map(n=>[n.id,folderOf(n)]));
 const g=new dagre.graphlib.Graph();g.setDefaultEdgeLabel(()=>({}));g.setGraph({rankdir:'LR',nodesep:40,ranksep:110});
 groups.forEach(f=>{const s=size(f);g.setNode(f,{width:s.w,height:s.h})});
 graph.edges.forEach(e=>{const a=folderOfId.get(e.source),b=folderOfId.get(e.target);if(a&&b&&a!==b)g.setEdge(a,b)});dagre.layout(g);
 const modules=groups.map(f=>{const p=g.node(f),s=size(f);return {id:`module:${f}`,folder:f,expanded:expanded.has(f),files:byFolder.get(f),position:{x:p.x-s.w/2,y:p.y-s.h/2},width:s.w,height:s.h,
  children:expanded.has(f)?byFolder.get(f).map((n,i)=>({id:n.id,position:{x:MODULE_CHILD.pad+(i%2)*(MODULE_CHILD.w+MODULE_CHILD.gap),y:MODULE_CHILD.head+Math.floor(i/2)*(MODULE_CHILD.h+MODULE_CHILD.gap)}})):[]}});
 const visible=(id)=>{const f=folderOfId.get(id);return expanded.has(f)?id:`module:${f}`};
 const agg=new Map();graph.edges.forEach(e=>{const s=visible(e.source),t=visible(e.target);if(s===t)return;const key=`${s}->${t}`;const cur=agg.get(key)??{id:key,source:s,target:t,count:0,fileEdges:[]};cur.count++;cur.fileEdges.push(e.id);agg.set(key,cur)});
 return {modules,edges:[...agg.values()]};
}
