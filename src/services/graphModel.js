// Pure graph-data utilities shared by every visualization mode. No rendering or layout here.
export const CATEGORIES = ['entry','page','component','service','utility','configuration'];
export const folderOf = (node) => node.path.includes('/') ? node.path.slice(0, node.path.lastIndexOf('/')) : '.';
export const getIncoming = (graph,id) => graph.edges.filter(e=>e.target===id).map(e=>e.source);
export const getOutgoing = (graph,id) => graph.edges.filter(e=>e.source===id).map(e=>e.target);
export function getNeighbors(graph,id,direction='all') {
 const ids=new Set([id]);
 graph.edges.forEach(e=>{if(e.source===id&&direction!=='incoming')ids.add(e.target);if(e.target===id&&direction!=='outgoing')ids.add(e.source)});
 return ids;
}
export function degreeMap(graph){const d=new Map(graph.nodes.map(n=>[n.id,0]));graph.edges.forEach(e=>{d.set(e.source,(d.get(e.source)??0)+1);d.set(e.target,(d.get(e.target)??0)+1)});return d}
/** Strongly connected components (Tarjan), returned as cycles with one concrete path each. */
export function findCycles(graph) {
 const out=new Map(graph.nodes.map(n=>[n.id,[]]));graph.edges.forEach(e=>out.get(e.source)?.push(e.target));
 let index=0;const idx=new Map(),low=new Map(),stack=[],on=new Set(),sccs=[];
 function strong(v){idx.set(v,index);low.set(v,index);index++;stack.push(v);on.add(v);
  for(const w of out.get(v)??[]){if(!idx.has(w)){strong(w);low.set(v,Math.min(low.get(v),low.get(w)))}else if(on.has(w))low.set(v,Math.min(low.get(v),idx.get(w)))}
  if(low.get(v)===idx.get(v)){const c=[];let w;do{w=stack.pop();on.delete(w);c.push(w)}while(w!==v);sccs.push(c)}}
 graph.nodes.forEach(n=>{if(!idx.has(n.id))strong(n.id)});
 const order=new Map(graph.nodes.map((n,i)=>[n.id,i]));const byId=new Map(graph.nodes.map(n=>[n.id,n]));
 return sccs.filter(c=>c.length>1||(out.get(c[0])??[]).includes(c[0])).map(c=>c.sort((a,b)=>order.get(a)-order.get(b))).sort((a,b)=>order.get(a[0])-order.get(b[0])).map((members,i)=>{
  const inside=new Set(members);const start=members[0];let path=[start];
  const seen=new Set();const walk=(v,trail)=>{for(const w of out.get(v)??[]){if(!inside.has(w))continue;if(w===start)return trail;if(seen.has(w))continue;seen.add(w);const r=walk(w,[...trail,w]);if(r)return r}return null};
  path=walk(start,[start])??members;
  const edges=path.map((s,j)=>`${s}-${path[(j+1)%path.length]}`);
  return {id:`cycle-${i+1}`,nodes:path,members,edges,modules:[...new Set(members.map(m=>folderOf(byId.get(m))))]};
 });
}
export function matchesSearch(node,search){return !search||node.label.toLowerCase().includes(search.trim().toLowerCase())||node.path.toLowerCase().includes(search.trim().toLowerCase())}
/** Hidden node ids for category filtering and neighbourhood focus. Layout positions are never recomputed for these. */
export function hiddenNodes(graph,{category='all',focusId=null,direction='all'}){
 const focus=focusId?getNeighbors(graph,focusId,direction):null;
 return new Set(graph.nodes.filter(n=>(category!=='all'&&n.category!==category)||(focus&&!focus.has(n.id))).map(n=>n.id));
}
/** What to emphasise: a selected file's connections, an active cycle, or search matches. */
export function computeEmphasis(graph,{selected=null,direction='all',activeCycle=null,showCycles=false,search='',cycles=[]}){
 const res={nodes:null,incoming:new Set(),outgoing:new Set(),cycleNodes:new Set(),cycleEdges:new Set()};
 const cyc=activeCycle?[activeCycle]:showCycles?cycles:[];
 cyc.forEach(c=>{c.members.forEach(id=>res.cycleNodes.add(id));c.edges.forEach(id=>res.cycleEdges.add(id))});
 if(activeCycle){res.nodes=new Set(activeCycle.members);return res}
 if(selected){res.nodes=getNeighbors(graph,selected,direction);graph.edges.forEach(e=>{if(e.target===selected&&direction!=='outgoing')res.incoming.add(e.id);if(e.source===selected&&direction!=='incoming')res.outgoing.add(e.id)});return res}
 if(search.trim())res.nodes=new Set(graph.nodes.filter(n=>matchesSearch(n,search)).map(n=>n.id));
 return res;
}
export function isValidGraph(g){return !!g&&Array.isArray(g.nodes)&&Array.isArray(g.edges)&&g.nodes.every(n=>n&&n.id&&n.label&&n.path)}
