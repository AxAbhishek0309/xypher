import { createFileRoute, Outlet } from '@tanstack/react-router';
import { WorkspaceShell } from '../components/repolens/Shared';
export const Route = createFileRoute('/app')({ component: AppLayout });
function AppLayout(){return <WorkspaceShell><Outlet /></WorkspaceShell>}
