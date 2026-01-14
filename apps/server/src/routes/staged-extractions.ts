import { Hono } from 'hono';
import { db } from '../db/index';
import { stagedExtractions, insights, activities, tasks, operations, personas } from '../db/schema';
import { eq } from 'drizzle-orm';

const app = new Hono();

// GET /api/sessions/:sessionId/staged-extractions - List extractions for a session
app.get('/sessions/:sessionId/staged-extractions', async (c) => {
  try {
    const sessionId = c.req.param('sessionId');

    const extractions = await db
      .select()
      .from(stagedExtractions)
      .where(eq(stagedExtractions.sessionId, sessionId))
      .all();

    return c.json(extractions);
  } catch (error) {
    console.error('Error fetching staged extractions:', error);
    return c.json({ error: 'Failed to fetch staged extractions' }, 500);
  }
});

// GET /api/research-rounds/:roundId/staged-extractions - List extractions for a round
app.get('/research-rounds/:roundId/staged-extractions', async (c) => {
  try {
    const roundId = c.req.param('roundId');

    const extractions = await db
      .select()
      .from(stagedExtractions)
      .where(eq(stagedExtractions.roundId, roundId))
      .all();

    return c.json(extractions);
  } catch (error) {
    console.error('Error fetching staged extractions:', error);
    return c.json({ error: 'Failed to fetch staged extractions' }, 500);
  }
});

// POST /api/sessions/:sessionId/staged-extractions - Create staged extraction
app.post('/sessions/:sessionId/staged-extractions', async (c) => {
  try {
    const sessionId = c.req.param('sessionId');
    const body = await c.req.json();

    // Get session to find projectId
    const session = await db.query.sessions.findFirst({
      where: eq(stagedExtractions.sessionId, sessionId),
    });

    if (!session) {
      return c.json({ error: 'Session not found' }, 404);
    }

    const id = `staged-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const extraction = {
      id,
      sessionId,
      roundId: body.roundId || null,
      projectId: session.projectId,
      type: body.type as 'insight' | 'workflow' | 'persona_update' | 'belief' | 'vocabulary',
      data: body.data,
      sourceText: body.sourceText || null,
      timestamp: body.timestamp || null,
      status: (body.status as 'pending' | 'accepted' | 'rejected' | 'merged') || 'pending',
      promotedEntityId: null,
      createdAt: new Date(),
    };

    await db.insert(stagedExtractions).values(extraction);

    return c.json(extraction, 201);
  } catch (error) {
    console.error('Error creating staged extraction:', error);
    return c.json({ error: 'Failed to create staged extraction' }, 500);
  }
});

// PUT /api/staged-extractions/:id - Update staged extraction
app.put('/:id', async (c) => {
  try {
    const id = c.req.param('id');
    const body = await c.req.json();

    const existing = await db
      .select()
      .from(stagedExtractions)
      .where(eq(stagedExtractions.id, id))
      .get();

    if (!existing) {
      return c.json({ error: 'Staged extraction not found' }, 404);
    }

    const updated = {
      type: body.type ?? existing.type,
      data: body.data ?? existing.data,
      sourceText: body.sourceText ?? existing.sourceText,
      timestamp: body.timestamp ?? existing.timestamp,
      status: body.status ?? existing.status,
    };

    await db.update(stagedExtractions).set(updated).where(eq(stagedExtractions.id, id));

    return c.json({ ...existing, ...updated });
  } catch (error) {
    console.error('Error updating staged extraction:', error);
    return c.json({ error: 'Failed to update staged extraction' }, 500);
  }
});

// DELETE /api/staged-extractions/:id - Delete staged extraction
app.delete('/:id', async (c) => {
  try {
    const id = c.req.param('id');

    const existing = await db
      .select()
      .from(stagedExtractions)
      .where(eq(stagedExtractions.id, id))
      .get();

    if (!existing) {
      return c.json({ error: 'Staged extraction not found' }, 404);
    }

    await db.delete(stagedExtractions).where(eq(stagedExtractions.id, id));
    return c.json({ success: true });
  } catch (error) {
    console.error('Error deleting staged extraction:', error);
    return c.json({ error: 'Failed to delete staged extraction' }, 500);
  }
});

// POST /api/staged-extractions/:id/promote - Promote staged extraction to real entity
app.post('/:id/promote', async (c) => {
  try {
    const id = c.req.param('id');

    const extraction = await db
      .select()
      .from(stagedExtractions)
      .where(eq(stagedExtractions.id, id))
      .get();

    if (!extraction) {
      return c.json({ error: 'Staged extraction not found' }, 404);
    }

    if (extraction.status === 'accepted') {
      return c.json({
        error: 'Extraction already promoted',
        promotedEntityId: extraction.promotedEntityId,
      }, 400);
    }

    let promotedEntityId: string | null = null;

    // Promote based on type
    switch (extraction.type) {
      case 'insight': {
        const data = extraction.data as {
          content: string;
          insightType: 'observation' | 'pattern' | 'quote' | 'pain_point';
          severity?: 'low' | 'medium' | 'high' | 'critical';
        };

        const insightId = `insight-${Date.now()}`;
        await db.insert(insights).values({
          id: insightId,
          projectId: extraction.projectId,
          sessionId: extraction.sessionId,
          content: data.content,
          type: data.insightType,
          severity: data.severity || null,
          linkedEntityType: null,
          linkedEntityId: null,
          createdAt: new Date(),
        });

        promotedEntityId = insightId;
        break;
      }

      case 'workflow': {
        const data = extraction.data as {
          activityName: string;
          tasks?: { name: string; operations: string[] }[];
        };

        const activityId = `activity-${Date.now()}`;
        await db.insert(activities).values({
          id: activityId,
          projectId: extraction.projectId,
          name: data.activityName,
          overview: null,
          frequency: null,
          importance: null,
          order: 0,
        });

        // Create tasks and operations if provided
        if (data.tasks && data.tasks.length > 0) {
          for (const [taskIndex, taskData] of data.tasks.entries()) {
            const taskId = `task-${Date.now()}-${taskIndex}`;
            await db.insert(tasks).values({
              id: taskId,
              activityId,
              name: taskData.name,
              goal: null,
              order: taskIndex,
            });

            if (taskData.operations && taskData.operations.length > 0) {
              for (const [opIndex, opName] of taskData.operations.entries()) {
                await db.insert(operations).values({
                  id: `op-${Date.now()}-${taskIndex}-${opIndex}`,
                  taskId,
                  name: opName,
                  details: null,
                  toolsUsed: [],
                  order: opIndex,
                });
              }
            }
          }
        }

        promotedEntityId = activityId;
        break;
      }

      case 'persona_update': {
        const data = extraction.data as {
          field: 'goals' | 'frustrations' | 'tools' | 'skills' | 'description';
          value: string;
          personaId?: string;
        };

        // For persona updates, we need to know which persona to update
        // This should be set via the roundId's targetPersonaId or passed explicitly
        if (!data.personaId) {
          return c.json({ error: 'personaId required for persona_update promotion' }, 400);
        }

        const persona = await db
          .select()
          .from(personas)
          .where(eq(personas.id, data.personaId))
          .get();

        if (!persona) {
          return c.json({ error: 'Target persona not found' }, 404);
        }

        // Update the persona field
        if (data.field === 'description') {
          await db.update(personas)
            .set({ description: data.value })
            .where(eq(personas.id, data.personaId));
        } else if (data.field === 'goals') {
          const currentGoals = persona.goals || [];
          await db.update(personas)
            .set({ goals: [...currentGoals, data.value] })
            .where(eq(personas.id, data.personaId));
        } else if (data.field === 'frustrations') {
          const currentFrustrations = persona.frustrations || [];
          await db.update(personas)
            .set({ frustrations: [...currentFrustrations, data.value] })
            .where(eq(personas.id, data.personaId));
        } else if (data.field === 'tools') {
          const currentTools = persona.tools || [];
          await db.update(personas)
            .set({ tools: [...currentTools, data.value] })
            .where(eq(personas.id, data.personaId));
        } else if (data.field === 'skills') {
          const currentSkills = persona.skills || [];
          await db.update(personas)
            .set({ skills: [...currentSkills, data.value] })
            .where(eq(personas.id, data.personaId));
        }

        promotedEntityId = data.personaId;
        break;
      }

      // TODO: Implement belief and vocabulary promotion
      case 'belief':
      case 'vocabulary':
        return c.json({ error: `Promotion for type '${extraction.type}' not yet implemented` }, 501);

      default:
        return c.json({ error: 'Unknown extraction type' }, 400);
    }

    // Mark extraction as accepted
    await db.update(stagedExtractions)
      .set({
        status: 'accepted',
        promotedEntityId,
      })
      .where(eq(stagedExtractions.id, id));

    return c.json({
      success: true,
      promotedEntityId,
      extraction: { ...extraction, status: 'accepted', promotedEntityId },
    });
  } catch (error) {
    console.error('Error promoting staged extraction:', error);
    return c.json({ error: 'Failed to promote staged extraction' }, 500);
  }
});

export default app;
