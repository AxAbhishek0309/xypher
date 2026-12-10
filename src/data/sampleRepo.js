// Sample JavaScript repository used by the public playground and as the explorer's demo fallback.
const files = [
 ['main.jsx','entry','src'],['App.jsx','entry','src'],
 ['Router.jsx','configuration','src'],['constants.js','configuration','src/config'],['theme.js','configuration','src/config'],
 ['Dashboard.jsx','page','src/pages'],['Repositories.jsx','page','src/pages'],['Explorer.jsx','page','src/pages'],['Settings.jsx','page','src/pages'],
 ['Sidebar.jsx','component','src/components'],['Header.jsx','component','src/components'],['Analytics.jsx','component','src/components'],['Metrics.jsx','component','src/components'],['RepositoryCard.jsx','component','src/components'],['DependencyGraph.jsx','component','src/components'],['ScanTimeline.jsx','component','src/components'],
 ['Button.jsx','component','src/components/ui'],['Modal.jsx','component','src/components/ui'],['Table.jsx','component','src/components/ui'],
 ['api.js','service','src/services'],['authService.js','service','src/services'],['repositoryService.js','service','src/services'],['scanService.js','service','src/services'],['graphService.js','service','src/services'],
 ['useAuth.js','utility','src/hooks'],['format.js','utility','src/utils'],['dates.js','utility','src/utils'],['store.js','utility','src/store'],
];
const imports = [
 ['main.jsx','App.jsx'],['App.jsx','Router.jsx'],['App.jsx','Sidebar.jsx'],['App.jsx','Header.jsx'],['App.jsx','theme.js'],
 ['Router.jsx','Dashboard.jsx'],['Router.jsx','Repositories.jsx'],['Router.jsx','Explorer.jsx'],['Router.jsx','Settings.jsx'],
 ['Dashboard.jsx','Analytics.jsx'],['Dashboard.jsx','Metrics.jsx'],['Dashboard.jsx','scanService.js'],['Analytics.jsx','App.jsx'],['Analytics.jsx','format.js'],['Metrics.jsx','format.js'],
 ['Repositories.jsx','RepositoryCard.jsx'],['Repositories.jsx','repositoryService.js'],['Repositories.jsx','Table.jsx'],['RepositoryCard.jsx','Button.jsx'],['RepositoryCard.jsx','format.js'],
 ['Explorer.jsx','DependencyGraph.jsx'],['Explorer.jsx','graphService.js'],['Explorer.jsx','ScanTimeline.jsx'],['ScanTimeline.jsx','dates.js'],['DependencyGraph.jsx','store.js'],['DependencyGraph.jsx','constants.js'],
 ['Settings.jsx','Modal.jsx'],['Settings.jsx','authService.js'],['Modal.jsx','Button.jsx'],['Sidebar.jsx','Button.jsx'],['Table.jsx','Button.jsx'],['Header.jsx','useAuth.js'],
 ['useAuth.js','authService.js'],['authService.js','api.js'],['authService.js','store.js'],['store.js','useAuth.js'],
 ['repositoryService.js','api.js'],['scanService.js','api.js'],['graphService.js','api.js'],['api.js','constants.js'],['dates.js','format.js'],
];
export const sampleRepository = {name:'acme/storefront-web',branch:'main',language:'JavaScript'};
export const sampleGraph = {
 nodes: files.map(([label,category,folder])=>({id:label,label,category,path:`${folder}/${label}`})),
 edges: imports.map(([source,target])=>({id:`${source}-${target}`,source,target,type:'import'})),
};
