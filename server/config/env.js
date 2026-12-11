import 'dotenv/config';

export function getServerConfig() {
  return {
    port: Number(process.env.PORT || 4000),
    mongodbUri: (process.env.MONGODB_URI || '').trim(),
    corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:3000',
    githubToken: (process.env.GITHUB_TOKEN || '').trim(),
    maxFilesPerScan: Math.max(10, Number(process.env.MAX_FILES_PER_SCAN || 250)),
  };
}
