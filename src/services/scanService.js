import { scans } from '../data/mock';
import { mockResponse } from './api';
export const listScans = () => mockResponse(scans);
export const runScan = (repository) => mockResponse({...scans[0],id:`scan-${Date.now()}`,repo:repository.name,time:'Just now',files:repository.files,dependencies:repository.dependencies,cycles:repository.cycles});
export function compareScans(before,after) {return {files:after.files-before.files,dependencies:after.dependencies-before.dependencies,cycles:after.cycles-before.cycles};}
