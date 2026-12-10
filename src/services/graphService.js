import dagre from '@dagrejs/dagre';
import { graphNodes, graphEdges } from '../data/mock';
import { mockResponse } from './api';
export const getGraph = () => mockResponse({nodes:graphNodes,edges:graphEdges});
export function layoutGraph(nodes,edges,direction='LR') {
 const graph=new dagre.graphlib.Graph();graph.setDefaultEdgeLabel(()=>({}));graph.setGraph({rankdir:direction,nodesep:38,ranksep:90});
 nodes.forEach(node=>graph.setNode(node.id,{width:190,height:76}));edges.forEach(edge=>graph.setEdge(edge.source,edge.target));dagre.layout(graph);
 return nodes.map(node=>({...node,position:{x:graph.node(node.id).x-95,y:graph.node(node.id).y-38}}));
}
export function connectedIds(id,edges,mode='all') {const ids=new Set([id]);edges.forEach(edge=>{if(edge.source===id&&mode!=='incoming')ids.add(edge.target);if(edge.target===id&&mode!=='outgoing')ids.add(edge.source);});return ids;}
