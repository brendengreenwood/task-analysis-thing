import { useEffect, useState } from 'react';
import { useParams, useLocation } from 'react-router-dom';
import { useStore } from '../store/useStore';
import { usePersonaStore } from '../store/personaStore';

export interface AgentContext {
  currentProject: {
    id: string;
    name: string;
  } | null;
  currentView:
    | 'dashboard'
    | 'task-analysis'
    | 'personas'
    | 'persona-detail'
    | 'sessions'
    | 'session-detail'
    | 'insights'
    | null;
  currentEntity: {
    type: 'persona' | 'session';
    id: string;
    name: string;
  } | null;
  currentTab?: string;
  currentTranscript?: string;
  currentSessionMode?: 'notes' | 'transcript';
}

interface UseAgentContextProps {
  projectId?: string;
  sessionMode?: 'notes' | 'transcript';
  sessionTranscript?: string;
  personaActiveTab?: string;
}

export function useAgentContext(props?: UseAgentContextProps): AgentContext {
  const routeParams = useParams();
  const location = useLocation();
  const { projects, initialized, loadProject } = useStore();
  const { personas } = usePersonaStore();

  const [sessionData, setSessionData] = useState<any>(null);

  // Use projectId from props if provided, otherwise from route params
  const projectId = props?.projectId || routeParams.projectId;
  const personaId = routeParams.personaId;
  const sessionId = routeParams.sessionId;

  // Ensure project is loaded
  useEffect(() => {
    if (projectId && initialized) {
      const exists = projects.find((p) => p.id === projectId);
      if (!exists) {
        console.log('[useAgentContext] Project not found in store, loading...', projectId);
        loadProject(projectId);
      }
    }
  }, [projectId, initialized, projects, loadProject]);

  // Fetch session data if on session detail page
  useEffect(() => {
    if (sessionId) {
      fetch(`/api/sessions/${sessionId}`)
        .then((res) => res.json())
        .then((data) => setSessionData(data))
        .catch((err) => console.error('Failed to fetch session:', err));
    } else {
      setSessionData(null);
    }
  }, [sessionId]);

  const currentProject = projectId && initialized ? projects.find((p) => p.id === projectId) || null : null;

  // Determine current view from path
  let currentView: AgentContext['currentView'] = null;
  if (location.pathname === `/projects/${projectId}`) {
    currentView = 'dashboard';
  } else if (location.pathname === `/projects/${projectId}/task-analysis`) {
    currentView = 'task-analysis';
  } else if (location.pathname === `/projects/${projectId}/personas`) {
    currentView = 'personas';
  } else if (location.pathname.startsWith(`/projects/${projectId}/personas/`)) {
    currentView = 'persona-detail';
  } else if (location.pathname === `/projects/${projectId}/sessions`) {
    currentView = 'sessions';
  } else if (location.pathname.startsWith(`/projects/${projectId}/sessions/`)) {
    currentView = 'session-detail';
  } else if (location.pathname === `/projects/${projectId}/insights`) {
    currentView = 'insights';
  }

  // Determine current entity
  let currentEntity: AgentContext['currentEntity'] = null;
  if (personaId) {
    const persona = personas.find((p) => p.id === personaId);
    if (persona) {
      currentEntity = {
        type: 'persona',
        id: persona.id,
        name: persona.name,
      };
    }
  } else if (sessionId && sessionData) {
    const sessionLabel = `${sessionData.type?.replace('_', ' ') || 'session'} - ${new Date(sessionData.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
    currentEntity = {
      type: 'session',
      id: sessionData.id,
      name: sessionLabel,
    };
  }

  const context = {
    currentProject: currentProject
      ? {
          id: currentProject.id,
          name: currentProject.name,
        }
      : null,
    currentView,
    currentEntity,
    currentTab: props?.personaActiveTab,
    currentSessionMode: props?.sessionMode,
    currentTranscript:
      props?.sessionMode === 'transcript' && props?.sessionTranscript
        ? props.sessionTranscript
        : undefined,
  };

  console.log('[useAgentContext]', {
    initialized,
    projectId,
    projectsCount: projects.length,
    projectsList: projects.map(p => ({ id: p.id, name: p.name })),
    currentProject: currentProject ? { id: currentProject.id, name: currentProject.name } : null,
    sessionMode: props?.sessionMode,
    hasTranscript: !!props?.sessionTranscript,
    transcriptLength: props?.sessionTranscript?.length,
  });

  return context;
}
