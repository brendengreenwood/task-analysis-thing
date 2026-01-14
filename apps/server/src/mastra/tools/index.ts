import { createTool } from '@mastra/core/tools';
import { z } from 'zod';

// Schema for project context passed from frontend
const projectContextSchema = z.object({
  projectId: z.string(),
  projectName: z.string(),
  activities: z.array(z.object({
    id: z.string(),
    name: z.string(),
    overview: z.string(),
    tasks: z.array(z.object({
      id: z.string(),
      name: z.string(),
      goal: z.string(),
      operations: z.array(z.object({
        id: z.string(),
        name: z.string(),
        detail: z.string(),
      })),
    })),
  })),
});

// Tool to get current project context (passed in message)
export const getProjectContextTool = createTool({
  id: 'get-project-context',
  description: 'Get the current project context including all activities, tasks, and operations. Always call this first to understand what already exists.',
  inputSchema: z.object({
    context: projectContextSchema.optional().describe('Current project context passed from frontend'),
  }),
  outputSchema: z.object({
    action: z.literal('getContext'),
    context: projectContextSchema.nullable(),
  }),
  execute: async ({ context }) => {
    console.log('[TOOL] get-project-context called');
    console.log('[TOOL] Context:', JSON.stringify(context, null, 2));
    return {
      action: 'getContext' as const,
      context: context || null,
    };
  },
});

// Add Activity Tool
export const addActivityTool = createTool({
  id: 'add-activity',
  description: 'Add a new activity to the current project. Activities are high-level work areas like "User Authentication", "Database Setup", etc.',
  inputSchema: z.object({
    name: z.string().describe('Name of the activity'),
    overview: z.string().optional().describe('Brief description of what this activity encompasses'),
  }),
  outputSchema: z.object({
    action: z.literal('addActivity'),
    payload: z.object({
      name: z.string(),
      overview: z.string(),
    }),
  }),
  execute: async ({ name, overview }) => {
    console.log('[TOOL] add-activity:', { name, overview });
    return {
      action: 'addActivity' as const,
      payload: {
        name,
        overview: overview || '',
      },
    };
  },
});

// Add Task Tool
export const addTaskTool = createTool({
  id: 'add-task',
  description: 'Add a new task to an existing activity. Tasks are specific objectives like "Implement login form", "Write unit tests", etc.',
  inputSchema: z.object({
    activityId: z.string().describe('ID of the activity to add the task to'),
    name: z.string().describe('Name of the task'),
    goal: z.string().optional().describe('The specific goal or outcome of this task'),
  }),
  outputSchema: z.object({
    action: z.literal('addTask'),
    payload: z.object({
      activityId: z.string(),
      name: z.string(),
      goal: z.string(),
    }),
  }),
  execute: async ({ activityId, name, goal }) => {
    console.log('[TOOL] add-task:', { activityId, name, goal });
    return {
      action: 'addTask' as const,
      payload: {
        activityId,
        name,
        goal: goal || '',
      },
    };
  },
});

// Add Operation Tool
export const addOperationTool = createTool({
  id: 'add-operation',
  description: 'Add a new operation to an existing task. Operations are granular steps like "Add email validation", "Create database migration", etc.',
  inputSchema: z.object({
    activityId: z.string().describe('ID of the parent activity'),
    taskId: z.string().describe('ID of the task to add the operation to'),
    name: z.string().describe('Name of the operation'),
    detail: z.string().optional().describe('Detailed description of the operation'),
  }),
  outputSchema: z.object({
    action: z.literal('addOperation'),
    payload: z.object({
      activityId: z.string(),
      taskId: z.string(),
      name: z.string(),
      detail: z.string(),
    }),
  }),
  execute: async ({ activityId, taskId, name, detail }) => {
    console.log('[TOOL] add-operation:', { activityId, taskId, name, detail });
    return {
      action: 'addOperation' as const,
      payload: {
        activityId,
        taskId,
        name,
        detail: detail || '',
      },
    };
  },
});

// Edit Activity Tool
export const editActivityTool = createTool({
  id: 'edit-activity',
  description: 'Edit an existing activity name or overview',
  inputSchema: z.object({
    activityId: z.string().describe('ID of the activity to edit'),
    name: z.string().optional().describe('New name for the activity'),
    overview: z.string().optional().describe('New overview for the activity'),
  }),
  outputSchema: z.object({
    action: z.literal('editActivity'),
    payload: z.object({
      activityId: z.string(),
      name: z.string().optional(),
      overview: z.string().optional(),
    }),
  }),
  execute: async ({ activityId, name, overview }) => {
    console.log('[TOOL] edit-activity:', { activityId, name, overview });
    return {
      action: 'editActivity' as const,
      payload: {
        activityId,
        name,
        overview,
      },
    };
  },
});

// Edit Task Tool
export const editTaskTool = createTool({
  id: 'edit-task',
  description: 'Edit an existing task name or goal',
  inputSchema: z.object({
    activityId: z.string().describe('ID of the parent activity'),
    taskId: z.string().describe('ID of the task to edit'),
    name: z.string().optional().describe('New name for the task'),
    goal: z.string().optional().describe('New goal for the task'),
  }),
  outputSchema: z.object({
    action: z.literal('editTask'),
    payload: z.object({
      activityId: z.string(),
      taskId: z.string(),
      name: z.string().optional(),
      goal: z.string().optional(),
    }),
  }),
  execute: async ({ activityId, taskId, name, goal }) => {
    console.log('[TOOL] edit-task:', { activityId, taskId, name, goal });
    return {
      action: 'editTask' as const,
      payload: {
        activityId,
        taskId,
        name,
        goal,
      },
    };
  },
});

// Edit Operation Tool
export const editOperationTool = createTool({
  id: 'edit-operation',
  description: 'Edit an existing operation name or detail',
  inputSchema: z.object({
    activityId: z.string().describe('ID of the parent activity'),
    taskId: z.string().describe('ID of the parent task'),
    operationId: z.string().describe('ID of the operation to edit'),
    name: z.string().optional().describe('New name for the operation'),
    detail: z.string().optional().describe('New detail for the operation'),
  }),
  outputSchema: z.object({
    action: z.literal('editOperation'),
    payload: z.object({
      activityId: z.string(),
      taskId: z.string(),
      operationId: z.string(),
      name: z.string().optional(),
      detail: z.string().optional(),
    }),
  }),
  execute: async ({ activityId, taskId, operationId, name, detail }) => {
    console.log('[TOOL] edit-operation:', { activityId, taskId, operationId, name, detail });
    return {
      action: 'editOperation' as const,
      payload: {
        activityId,
        taskId,
        operationId,
        name,
        detail,
      },
    };
  },
});

// Delete Activity Tool
export const deleteActivityTool = createTool({
  id: 'delete-activity',
  description: 'Delete an activity and all its tasks and operations',
  inputSchema: z.object({
    activityId: z.string().describe('ID of the activity to delete'),
  }),
  outputSchema: z.object({
    action: z.literal('deleteActivity'),
    payload: z.object({
      activityId: z.string(),
    }),
  }),
  execute: async ({ activityId }) => {
    console.log('[TOOL] delete-activity:', { activityId });
    return {
      action: 'deleteActivity' as const,
      payload: { activityId },
    };
  },
});

// Delete Task Tool
export const deleteTaskTool = createTool({
  id: 'delete-task',
  description: 'Delete a task and all its operations',
  inputSchema: z.object({
    activityId: z.string().describe('ID of the parent activity'),
    taskId: z.string().describe('ID of the task to delete'),
  }),
  outputSchema: z.object({
    action: z.literal('deleteTask'),
    payload: z.object({
      activityId: z.string(),
      taskId: z.string(),
    }),
  }),
  execute: async ({ activityId, taskId }) => {
    console.log('[TOOL] delete-task:', { activityId, taskId });
    return {
      action: 'deleteTask' as const,
      payload: { activityId, taskId },
    };
  },
});

// Delete Operation Tool
export const deleteOperationTool = createTool({
  id: 'delete-operation',
  description: 'Delete an operation',
  inputSchema: z.object({
    activityId: z.string().describe('ID of the parent activity'),
    taskId: z.string().describe('ID of the parent task'),
    operationId: z.string().describe('ID of the operation to delete'),
  }),
  outputSchema: z.object({
    action: z.literal('deleteOperation'),
    payload: z.object({
      activityId: z.string(),
      taskId: z.string(),
      operationId: z.string(),
    }),
  }),
  execute: async ({ activityId, taskId, operationId }) => {
    console.log('[TOOL] delete-operation:', { activityId, taskId, operationId });
    return {
      action: 'deleteOperation' as const,
      payload: { activityId, taskId, operationId },
    };
  },
});

// Bulk add tool for creating multiple items at once
export const bulkAddTool = createTool({
  id: 'bulk-add',
  description: 'Add multiple activities, tasks, and operations at once. Use this when the user describes a complex workflow that involves multiple items.',
  inputSchema: z.object({
    items: z.array(z.discriminatedUnion('type', [
      z.object({
        type: z.literal('activity'),
        name: z.string(),
        overview: z.string().optional(),
        tasks: z.array(z.object({
          name: z.string(),
          goal: z.string().optional(),
          operations: z.array(z.object({
            name: z.string(),
            detail: z.string().optional(),
          })).optional(),
        })).optional(),
      }),
      z.object({
        type: z.literal('task'),
        activityId: z.string(),
        name: z.string(),
        goal: z.string().optional(),
        operations: z.array(z.object({
          name: z.string(),
          detail: z.string().optional(),
        })).optional(),
      }),
      z.object({
        type: z.literal('operation'),
        activityId: z.string(),
        taskId: z.string(),
        name: z.string(),
        detail: z.string().optional(),
      }),
    ])),
  }),
  outputSchema: z.object({
    action: z.literal('bulkAdd'),
    payload: z.object({
      items: z.array(z.any()),
    }),
  }),
  execute: async ({ items }) => {
    console.log('[TOOL] bulk-add:', JSON.stringify(items, null, 2));
    return {
      action: 'bulkAdd' as const,
      payload: { items },
    };
  },
});

// Create Session Tool (for research assistant)
export const createSessionTool = createTool({
  id: 'create-session',
  description: 'Create a new research session (interview, usability test, observation, etc.)',
  inputSchema: z.object({
    type: z.enum(['interview', 'usability_test', 'observation', 'survey', 'focus_group']).describe('Type of research session'),
    participantName: z.string().optional().describe('Name of the participant'),
    date: z.string().describe('Date of the session (ISO format or natural language like "today")'),
    notes: z.string().optional().describe('Session notes or summary'),
    personaId: z.string().optional().describe('ID of the persona this session is linked to'),
  }),
  outputSchema: z.object({
    action: z.literal('createSession'),
    payload: z.object({
      type: z.string(),
      participantName: z.string().optional(),
      date: z.string(),
      notes: z.string().optional(),
      personaId: z.string().optional(),
    }),
  }),
  execute: async ({ type, participantName, date, notes, personaId }) => {
    console.log('[TOOL] create-session:', { type, participantName, date, notes, personaId });
    return {
      action: 'createSession' as const,
      payload: {
        type,
        participantName,
        date,
        notes,
        personaId,
      },
    };
  },
});

// Create Insight Tool
export const createInsightTool = createTool({
  id: 'create-insight',
  description: 'Create a new insight from research (observation, pattern, quote, pain point)',
  inputSchema: z.object({
    content: z.string().describe('The insight content'),
    type: z.enum(['observation', 'pattern', 'quote', 'pain_point']).describe('Type of insight'),
    severity: z.enum(['low', 'medium', 'high', 'critical']).optional().describe('Severity (mainly for pain points)'),
    linkedEntityType: z.enum(['persona', 'activity', 'task', 'operation', 'session']).optional().describe('Type of entity to link to'),
    linkedEntityId: z.string().optional().describe('ID of entity to link to'),
  }),
  outputSchema: z.object({
    action: z.literal('createInsight'),
    payload: z.object({
      content: z.string(),
      type: z.string(),
      severity: z.string().optional(),
      linkedEntityType: z.string().optional(),
      linkedEntityId: z.string().optional(),
    }),
  }),
  execute: async ({ content, type, severity, linkedEntityType, linkedEntityId }) => {
    console.log('[TOOL] create-insight:', { content, type, severity, linkedEntityType, linkedEntityId });
    return {
      action: 'createInsight' as const,
      payload: {
        content,
        type,
        severity,
        linkedEntityType,
        linkedEntityId,
      },
    };
  },
});

// Create Persona Tool
export const createPersonaTool = createTool({
  id: 'create-persona',
  description: 'Create a new persona (user archetype)',
  inputSchema: z.object({
    name: z.string().describe('Persona name or title'),
    role: z.string().optional().describe('Job title or role'),
    goals: z.string().optional().describe('Persona goals'),
    frustrations: z.string().optional().describe('Persona frustrations'),
  }),
  outputSchema: z.object({
    action: z.literal('createPersona'),
    payload: z.object({
      name: z.string(),
      role: z.string().optional(),
      goals: z.string().optional(),
      frustrations: z.string().optional(),
    }),
  }),
  execute: async ({ name, role, goals, frustrations }) => {
    console.log('[TOOL] create-persona:', { name, role, goals, frustrations });
    return {
      action: 'createPersona' as const,
      payload: {
        name,
        role,
        goals,
        frustrations,
      },
    };
  },
});

// Create Activity Tool (research version)
export const createActivityTool = createTool({
  id: 'create-activity',
  description: 'Create a new activity (high-level workflow)',
  inputSchema: z.object({
    name: z.string().describe('Activity name'),
    overview: z.string().optional().describe('Activity description'),
    personaIds: z.array(z.string()).optional().describe('IDs of personas who perform this activity'),
  }),
  outputSchema: z.object({
    action: z.literal('createActivity'),
    payload: z.object({
      name: z.string(),
      overview: z.string().optional(),
      personaIds: z.array(z.string()).optional(),
    }),
  }),
  execute: async ({ name, overview, personaIds }) => {
    console.log('[TOOL] create-activity:', { name, overview, personaIds });
    return {
      action: 'createActivity' as const,
      payload: {
        name,
        overview,
        personaIds,
      },
    };
  },
});

// Create Task Tool (research version)
export const createTaskTool = createTool({
  id: 'create-task',
  description: 'Create a new task within an activity',
  inputSchema: z.object({
    activityId: z.string().describe('ID of the parent activity'),
    name: z.string().describe('Task name'),
    goal: z.string().optional().describe('Task goal'),
  }),
  outputSchema: z.object({
    action: z.literal('createTask'),
    payload: z.object({
      activityId: z.string(),
      name: z.string(),
      goal: z.string().optional(),
    }),
  }),
  execute: async ({ activityId, name, goal }) => {
    console.log('[TOOL] create-task:', { activityId, name, goal });
    return {
      action: 'createTask' as const,
      payload: {
        activityId,
        name,
        goal,
      },
    };
  },
});

// Create Operation Tool (research version)
export const createOperationTool = createTool({
  id: 'create-operation',
  description: 'Create a new operation within a task',
  inputSchema: z.object({
    activityId: z.string().describe('ID of the parent activity'),
    taskId: z.string().describe('ID of the parent task'),
    name: z.string().describe('Operation name'),
    detail: z.string().optional().describe('Operation details'),
  }),
  outputSchema: z.object({
    action: z.literal('createOperation'),
    payload: z.object({
      activityId: z.string(),
      taskId: z.string(),
      name: z.string(),
      detail: z.string().optional(),
    }),
  }),
  execute: async ({ activityId, taskId, name, detail }) => {
    console.log('[TOOL] create-operation:', { activityId, taskId, name, detail });
    return {
      action: 'createOperation' as const,
      payload: {
        activityId,
        taskId,
        name,
        detail,
      },
    };
  },
});

// Query Personas Tool
export const queryPersonasTool = createTool({
  id: 'query-personas',
  description: 'Get list of all personas in the current project',
  inputSchema: z.object({
    context: z.any().optional().describe('Project context (passed automatically)'),
  }),
  outputSchema: z.object({
    action: z.literal('queryPersonas'),
    payload: z.object({
      personas: z.array(z.any()),
    }),
  }),
  execute: async ({ context }) => {
    console.log('[TOOL] query-personas');
    return {
      action: 'queryPersonas' as const,
      payload: {
        personas: [], // Will be populated by frontend
      },
    };
  },
});

// Query Activities Tool
export const queryActivitiesTool = createTool({
  id: 'query-activities',
  description: 'Get list of activities, optionally filtered by persona',
  inputSchema: z.object({
    personaId: z.string().optional().describe('Optional persona ID to filter by'),
    context: z.any().optional().describe('Project context (passed automatically)'),
  }),
  outputSchema: z.object({
    action: z.literal('queryActivities'),
    payload: z.object({
      personaId: z.string().optional(),
      activities: z.array(z.any()),
    }),
  }),
  execute: async ({ personaId, context }) => {
    console.log('[TOOL] query-activities:', { personaId });
    return {
      action: 'queryActivities' as const,
      payload: {
        personaId,
        activities: [], // Will be populated by frontend
      },
    };
  },
});

// Query Insights Tool
export const queryInsightsTool = createTool({
  id: 'query-insights',
  description: 'Search insights by keyword or filter by type',
  inputSchema: z.object({
    keyword: z.string().optional().describe('Keyword to search for in insight content'),
    type: z.enum(['observation', 'pattern', 'quote', 'pain_point']).optional().describe('Filter by insight type'),
    context: z.any().optional().describe('Project context (passed automatically)'),
  }),
  outputSchema: z.object({
    action: z.literal('queryInsights'),
    payload: z.object({
      keyword: z.string().optional(),
      type: z.string().optional(),
      insights: z.array(z.any()),
    }),
  }),
  execute: async ({ keyword, type, context }) => {
    console.log('[TOOL] query-insights:', { keyword, type });
    return {
      action: 'queryInsights' as const,
      payload: {
        keyword,
        type,
        insights: [], // Will be populated by frontend
      },
    };
  },
});

export const tools = {
  getProjectContextTool,
  addActivityTool,
  addTaskTool,
  addOperationTool,
  editActivityTool,
  editTaskTool,
  editOperationTool,
  deleteActivityTool,
  deleteTaskTool,
  deleteOperationTool,
  bulkAddTool,
};

// Create Staged Extraction Tool - for research assistant to propose entities without directly creating them
export const createStagedExtractionTool = createTool({
  id: 'create-staged-extraction',
  description: 'Create a staged extraction from research data. This proposes an insight, workflow, or persona update for user review before it becomes a real entity. ALWAYS use this instead of creating entities directly.',
  inputSchema: z.object({
    type: z.enum(['insight', 'workflow', 'persona_update', 'belief', 'vocabulary']).describe('Type of extraction'),
    sessionId: z.string().describe('ID of the session this extraction came from'),
    roundId: z.string().optional().describe('ID of the research round (if applicable)'),
    data: z.object({
      // For insights:
      content: z.string().optional().describe('The insight content'),
      insightType: z.enum(['observation', 'pattern', 'quote', 'pain_point']).optional().describe('Type of insight'),
      severity: z.enum(['low', 'medium', 'high', 'critical']).optional().describe('Severity (for pain points)'),

      // For workflows:
      activityName: z.string().optional().describe('Activity name'),
      tasks: z.array(z.object({
        name: z.string(),
        operations: z.array(z.string()),
      })).optional().describe('Tasks within the activity'),

      // For persona updates:
      field: z.enum(['goals', 'frustrations', 'tools', 'skills', 'description']).optional().describe('Which persona field to update'),
      value: z.string().optional().describe('Value to add or set'),
      personaId: z.string().optional().describe('ID of persona to update'),

      // For beliefs:
      belief: z.string().optional().describe('What the user believes'),
      reality: z.string().optional().describe('What is actually true'),
      isMismatch: z.boolean().optional().describe('Is there a mismatch between belief and reality'),

      // For vocabulary:
      userTerm: z.string().optional().describe('Term the user uses'),
      systemTerm: z.string().optional().describe('What it means in system terms'),
    }).describe('Extraction data (varies by type)'),
    sourceText: z.string().optional().describe('Transcript excerpt this came from'),
    timestamp: z.string().optional().describe('Timestamp in transcript'),
  }),
  outputSchema: z.object({
    action: z.literal('createStagedExtraction'),
    payload: z.object({
      type: z.string(),
      sessionId: z.string(),
      roundId: z.string().optional(),
      data: z.any(),
      sourceText: z.string().optional(),
      timestamp: z.string().optional(),
    }),
  }),
  execute: async ({ type, sessionId, roundId, data, sourceText, timestamp }) => {
    console.log('[TOOL] create-staged-extraction:', { type, sessionId, roundId, data, sourceText, timestamp });
    return {
      action: 'createStagedExtraction' as const,
      payload: {
        type,
        sessionId,
        roundId,
        data,
        sourceText,
        timestamp,
      },
    };
  },
});

export const researchTools = {
  createStagedExtractionTool,
  queryPersonasTool,
  queryActivitiesTool,
  queryInsightsTool,
};
