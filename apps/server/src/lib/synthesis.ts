import { StagedExtraction } from '../db/schema';

// Simple text similarity using Jaccard similarity on words
function jaccardSimilarity(text1: string, text2: string): number {
  const words1 = new Set(text1.toLowerCase().split(/\s+/));
  const words2 = new Set(text2.toLowerCase().split(/\s+/));

  const intersection = new Set([...words1].filter(x => words2.has(x)));
  const union = new Set([...words1, ...words2]);

  return intersection.size / union.size;
}

// Get content text from extraction data
function getContentText(extraction: any): string {
  const data = extraction.data;

  if (data.content) return data.content;
  if (data.activityName) return data.activityName;
  if (data.value) return data.value;
  if (data.belief) return data.belief;
  if (data.userTerm) return data.userTerm;

  return '';
}

export interface PatternGroup {
  id: string;
  name: string;
  type: string;
  extractionIds: string[];
  sessionCount: number;
  sessions: { sessionId: string; count: number }[];
  confidence: 'strong' | 'moderate' | 'weak';
  synthesizedData: any;
  status: 'pending';
}

export function synthesizeExtractions(extractions: any[]): PatternGroup[] {
  const patterns: PatternGroup[] = [];
  const processed = new Set<string>();

  // Group by type first
  const byType = extractions.reduce((acc, ext) => {
    if (!acc[ext.type]) acc[ext.type] = [];
    acc[ext.type].push(ext);
    return acc;
  }, {} as Record<string, any[]>);

  // For each type, find similar extractions
  for (const [type, typeExtractions] of Object.entries(byType)) {
    for (let i = 0; i < typeExtractions.length; i++) {
      const extraction = typeExtractions[i];

      if (processed.has(extraction.id)) continue;

      const similar: any[] = [extraction];
      processed.add(extraction.id);

      const content1 = getContentText(extraction);
      if (!content1) continue;

      // Find similar extractions (similarity > 0.4)
      for (let j = i + 1; j < typeExtractions.length; j++) {
        const other = typeExtractions[j];
        if (processed.has(other.id)) continue;

        const content2 = getContentText(other);
        if (!content2) continue;

        const similarity = jaccardSimilarity(content1, content2);

        if (similarity > 0.4) {
          similar.push(other);
          processed.add(other.id);
        }
      }

      // Count unique sessions
      const sessionCounts = similar.reduce((acc, ext) => {
        acc[ext.sessionId] = (acc[ext.sessionId] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      const sessionCount = Object.keys(sessionCounts).length;

      // Determine confidence
      let confidence: 'strong' | 'moderate' | 'weak';
      if (sessionCount >= 3) confidence = 'strong';
      else if (sessionCount === 2) confidence = 'moderate';
      else confidence = 'weak';

      // Create synthesized version (for now, just use the longest/most detailed one)
      const synthesized = similar.reduce((best, current) => {
        const bestContent = getContentText(best);
        const currentContent = getContentText(current);
        return currentContent.length > bestContent.length ? current : best;
      });

      // Create pattern name (first ~50 chars of content)
      const patternName = getContentText(synthesized).substring(0, 50);

      patterns.push({
        id: `pattern-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        name: patternName,
        type,
        extractionIds: similar.map(e => e.id),
        sessionCount,
        sessions: Object.entries(sessionCounts).map(([sessionId, count]) => ({
          sessionId,
          count,
        })),
        confidence,
        synthesizedData: synthesized.data,
        status: 'pending',
      });
    }
  }

  // Sort by confidence and session count
  return patterns.sort((a, b) => {
    const confOrder = { strong: 3, moderate: 2, weak: 1 };
    const confDiff = confOrder[b.confidence] - confOrder[a.confidence];
    if (confDiff !== 0) return confDiff;
    return b.sessionCount - a.sessionCount;
  });
}
