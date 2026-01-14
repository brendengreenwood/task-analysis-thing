import { Hono } from 'hono';
import { db } from '../db/index';
import { researchRounds, sessionRounds, sessions, stagedExtractions } from '../db/schema';
import { eq, and } from 'drizzle-orm';
import { synthesizeExtractions } from '../lib/synthesis';

const app = new Hono();

// GET /api/projects/:projectId/research-rounds - List rounds for a project
app.get('/projects/:projectId/research-rounds', async (c) => {
  try {
    const projectId = c.req.param('projectId');

    const rounds = await db
      .select()
      .from(researchRounds)
      .where(eq(researchRounds.projectId, projectId))
      .all();

    return c.json(rounds);
  } catch (error) {
    console.error('Error fetching research rounds:', error);
    return c.json({ error: 'Failed to fetch research rounds' }, 500);
  }
});

// POST /api/projects/:projectId/research-rounds - Create research round
app.post('/projects/:projectId/research-rounds', async (c) => {
  try {
    const projectId = c.req.param('projectId');
    const body = await c.req.json();

    const id = `round-${Date.now()}`;
    const round = {
      id,
      projectId,
      name: body.name,
      description: body.description || null,
      targetPersonaId: body.targetPersonaId || null,
      status: (body.status as 'active' | 'synthesizing' | 'complete') || 'active',
      createdAt: new Date(),
      completedAt: null,
    };

    await db.insert(researchRounds).values(round);

    return c.json(round, 201);
  } catch (error) {
    console.error('Error creating research round:', error);
    return c.json({ error: 'Failed to create research round' }, 500);
  }
});

// GET /api/research-rounds/:id - Get research round with sessions
app.get('/:id', async (c) => {
  try {
    const id = c.req.param('id');

    const round = await db
      .select()
      .from(researchRounds)
      .where(eq(researchRounds.id, id))
      .get();

    if (!round) {
      return c.json({ error: 'Research round not found' }, 404);
    }

    // Get sessions in this round
    const roundSessions = await db
      .select({
        session: sessions,
      })
      .from(sessionRounds)
      .innerJoin(sessions, eq(sessions.id, sessionRounds.sessionId))
      .where(eq(sessionRounds.roundId, id))
      .all();

    // Get count of staged extractions
    const extractionCount = await db
      .select()
      .from(stagedExtractions)
      .where(eq(stagedExtractions.roundId, id))
      .all();

    return c.json({
      ...round,
      sessions: roundSessions.map((rs) => rs.session),
      extractionCount: extractionCount.length,
    });
  } catch (error) {
    console.error('Error fetching research round:', error);
    return c.json({ error: 'Failed to fetch research round' }, 500);
  }
});

// PUT /api/research-rounds/:id - Update research round
app.put('/:id', async (c) => {
  try {
    const id = c.req.param('id');
    const body = await c.req.json();

    const existing = await db
      .select()
      .from(researchRounds)
      .where(eq(researchRounds.id, id))
      .get();

    if (!existing) {
      return c.json({ error: 'Research round not found' }, 404);
    }

    const updated = {
      name: body.name ?? existing.name,
      description: body.description ?? existing.description,
      targetPersonaId: body.targetPersonaId ?? existing.targetPersonaId,
      status: body.status ?? existing.status,
      completedAt: body.status === 'complete' && !existing.completedAt
        ? new Date()
        : existing.completedAt,
    };

    await db.update(researchRounds).set(updated).where(eq(researchRounds.id, id));

    return c.json({ ...existing, ...updated });
  } catch (error) {
    console.error('Error updating research round:', error);
    return c.json({ error: 'Failed to update research round' }, 500);
  }
});

// DELETE /api/research-rounds/:id - Delete research round
app.delete('/:id', async (c) => {
  try {
    const id = c.req.param('id');

    const existing = await db
      .select()
      .from(researchRounds)
      .where(eq(researchRounds.id, id))
      .get();

    if (!existing) {
      return c.json({ error: 'Research round not found' }, 404);
    }

    await db.delete(researchRounds).where(eq(researchRounds.id, id));
    return c.json({ success: true });
  } catch (error) {
    console.error('Error deleting research round:', error);
    return c.json({ error: 'Failed to delete research round' }, 500);
  }
});

// POST /api/research-rounds/:roundId/sessions/:sessionId - Link session to round
app.post('/:roundId/sessions/:sessionId', async (c) => {
  try {
    const roundId = c.req.param('roundId');
    const sessionId = c.req.param('sessionId');

    // Check if link already exists
    const existing = await db
      .select()
      .from(sessionRounds)
      .where(
        and(
          eq(sessionRounds.roundId, roundId),
          eq(sessionRounds.sessionId, sessionId)
        )
      )
      .get();

    if (existing) {
      return c.json({ message: 'Session already linked to round' });
    }

    await db.insert(sessionRounds).values({
      roundId,
      sessionId,
    });

    return c.json({ success: true }, 201);
  } catch (error) {
    console.error('Error linking session to round:', error);
    return c.json({ error: 'Failed to link session to round' }, 500);
  }
});

// DELETE /api/research-rounds/:roundId/sessions/:sessionId - Unlink session from round
app.delete('/:roundId/sessions/:sessionId', async (c) => {
  try {
    const roundId = c.req.param('roundId');
    const sessionId = c.req.param('sessionId');

    await db
      .delete(sessionRounds)
      .where(
        and(
          eq(sessionRounds.roundId, roundId),
          eq(sessionRounds.sessionId, sessionId)
        )
      );

    return c.json({ success: true });
  } catch (error) {
    console.error('Error unlinking session from round:', error);
    return c.json({ error: 'Failed to unlink session from round' }, 500);
  }
});

// GET /api/research-rounds/:roundId/synthesis - Run synthesis to find patterns
app.get('/:roundId/synthesis', async (c) => {
  try {
    const roundId = c.req.param('roundId');

    // Get all pending staged extractions for this round
    const extractions = await db
      .select()
      .from(stagedExtractions)
      .where(
        and(
          eq(stagedExtractions.roundId, roundId),
          eq(stagedExtractions.status, 'pending')
        )
      )
      .all();

    if (extractions.length === 0) {
      return c.json({ patterns: [], message: 'No pending extractions to synthesize' });
    }

    // Run synthesis algorithm
    const patterns = synthesizeExtractions(extractions);

    return c.json({
      patterns,
      totalExtractions: extractions.length,
      roundId,
    });
  } catch (error) {
    console.error('Error synthesizing round:', error);
    return c.json({ error: 'Failed to synthesize round' }, 500);
  }
});

export default app;
