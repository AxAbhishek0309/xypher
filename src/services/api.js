// Replace mock adapters with Express REST calls when the backend is available.
export const API_BASE_URL = '/api';
export async function request(path, options = {}) {
 const response = await fetch(`${API_BASE_URL}${path}`, {...options, headers: {'Content-Type':'application/json',...options.headers}});
 if (!response.ok) throw new Error(`Request failed (${response.status})`);
 return response.json();
}
export const mockResponse = (data) => Promise.resolve(structuredClone(data));
