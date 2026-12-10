import { repositories } from '../data/mock';
import { mockResponse } from './api';
export const listRepositories = () => mockResponse(repositories);
export function validateRepositoryUrl(value) {return /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/?$/.test(value.trim());}
export function connectRepository(value) {
 if (!validateRepositoryUrl(value)) throw new Error('Enter a valid GitHub URL, such as https://github.com/owner/repository.');
 const [owner,name] = value.trim().replace(/\/$/,'').split('/').slice(-2);
 return mockResponse({id:name,name,owner,description:'Newly connected demo repository. Run a scan to explore its structure.',language:'JavaScript',branch:'main',files:0,dependencies:0,cycles:0,health:100,scan:'Not scanned',commit:'—'});
}
