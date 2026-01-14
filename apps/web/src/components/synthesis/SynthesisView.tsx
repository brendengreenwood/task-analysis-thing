import React, { useState } from 'react';
import { CheckCircle, ChevronDown, ChevronRight, Eye } from 'lucide-react';
import { useStagedExtractionStore } from '../../store/stagedExtractionStore';
import { DiffPreview } from '../DiffPreview';

interface Pattern {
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

interface SynthesisViewProps {
  patterns: Pattern[];
  roundId: string;
  onRefresh: () => void;
}

export const SynthesisView: React.FC<SynthesisViewProps> = ({ patterns, roundId, onRefresh }) => {
  const [expandedPatterns, setExpandedPatterns] = useState<Set<string>>(new Set());
  const [showDiffPreview, setShowDiffPreview] = useState(false);
  const [previewExtractions, setPreviewExtractions] = useState<any[]>([]);
  const [currentPattern, setCurrentPattern] = useState<Pattern | null>(null);
  const [editingExtractionId, setEditingExtractionId] = useState<string | null>(null);
  const [editData, setEditData] = useState<any>(null);
  const { promoteExtraction, extractions, fetchExtractionsByRound, updateExtraction } = useStagedExtractionStore();

  React.useEffect(() => {
    fetchExtractionsByRound(roundId);
  }, [roundId, fetchExtractionsByRound]);

  const togglePattern = (patternId: string) => {
    const newExpanded = new Set(expandedPatterns);
    if (newExpanded.has(patternId)) {
      newExpanded.delete(patternId);
    } else {
      newExpanded.add(patternId);
    }
    setExpandedPatterns(newExpanded);
  };

  const handlePreviewPattern = (pattern: Pattern) => {
    // Get the actual extraction objects from the store
    const patternExtractions = extractions.filter(e =>
      pattern.extractionIds.includes(e.id)
    );
    setPreviewExtractions(patternExtractions);
    setCurrentPattern(pattern);
    setShowDiffPreview(true);
  };

  const handleConfirmPromotion = async () => {
    if (!currentPattern) return;

    try {
      // Promote all extractions in this pattern
      for (const extractionId of currentPattern.extractionIds) {
        await promoteExtraction(extractionId);
      }

      setShowDiffPreview(false);
      setCurrentPattern(null);
      setPreviewExtractions([]);

      // Refresh to update UI
      onRefresh();
    } catch (error) {
      console.error('Failed to promote pattern:', error);
    }
  };

  const handleEditExtraction = (extraction: any) => {
    setEditingExtractionId(extraction.id);
    setEditData({ ...extraction.data });
  };

  const handleCancelEdit = () => {
    setEditingExtractionId(null);
    setEditData(null);
  };

  const handleSaveEdit = async (extractionId: string) => {
    try {
      await updateExtraction(extractionId, { data: editData });
      setEditingExtractionId(null);
      setEditData(null);
      await fetchExtractionsByRound(roundId); // Refresh extractions
    } catch (error) {
      console.error('Failed to update extraction:', error);
    }
  };

  const strongPatterns = patterns.filter((p) => p.confidence === 'strong');
  const moderatePatterns = patterns.filter((p) => p.confidence === 'moderate');
  const weakPatterns = patterns.filter((p) => p.confidence === 'weak');

  const getConfidenceColor = (confidence: string) => {
    const colors: Record<string, string> = {
      strong: 'green',
      moderate: 'yellow',
      weak: 'zinc',
    };
    return colors[confidence] || 'zinc';
  };

  const getTypeIcon = (type: string) => {
    const icons: Record<string, string> = {
      insight: '💡',
      workflow: '⚙️',
      persona_update: '👤',
      belief: '🧠',
      vocabulary: '📚',
    };
    return icons[type] || '📋';
  };

  const renderPattern = (pattern: Pattern) => {
    const isExpanded = expandedPatterns.has(pattern.id);
    const color = getConfidenceColor(pattern.confidence);

    return (
      <div
        key={pattern.id}
        className={`border border-${color}-500/30 bg-${color}-500/10 mb-3`}
      >
        <div
          className="p-3 cursor-pointer hover:bg-${color}-500/20 transition-colors"
          onClick={() => togglePattern(pattern.id)}
        >
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                {isExpanded ? (
                  <ChevronDown className="w-4 h-4 text-zinc-400" />
                ) : (
                  <ChevronRight className="w-4 h-4 text-zinc-400" />
                )}
                <span className="text-sm font-medium text-zinc-200">
                  {getTypeIcon(pattern.type)} {pattern.name}
                  {pattern.name.length > 50 && '...'}
                </span>
              </div>

              <div className="flex items-center gap-3 text-xs text-zinc-500 ml-6">
                <span>
                  {pattern.sessionCount}/{pattern.sessionCount} sessions
                </span>
                <span className={`text-${color}-400`}>{pattern.confidence} pattern</span>
              </div>
            </div>

            <button
              onClick={(e) => {
                e.stopPropagation();
                handlePreviewPattern(pattern);
              }}
              className="flex items-center gap-1 px-3 py-1 bg-green-600/20 text-green-300 border border-green-500/30 hover:bg-green-600/30 text-xs transition-colors"
            >
              <Eye className="w-3 h-3" />
              review & promote
            </button>
          </div>
        </div>

        {isExpanded && (
          <div className="border-t border-${color}-500/30 p-3 bg-zinc-900">
            <div className="mb-3">
              <h4 className="text-xs font-medium text-zinc-400 mb-2">synthesized content:</h4>
              <div className="text-sm text-zinc-300">
                {pattern.type === 'insight' && (
                  <div>
                    <p>{pattern.synthesizedData.content}</p>
                    {pattern.synthesizedData.severity && (
                      <span
                        className={`inline-block mt-2 px-1.5 py-0.5 text-xs bg-${
                          pattern.synthesizedData.severity === 'critical' ||
                          pattern.synthesizedData.severity === 'high'
                            ? 'red'
                            : pattern.synthesizedData.severity === 'medium'
                            ? 'orange'
                            : 'yellow'
                        }-500/20 text-${
                          pattern.synthesizedData.severity === 'critical' ||
                          pattern.synthesizedData.severity === 'high'
                            ? 'red'
                            : pattern.synthesizedData.severity === 'medium'
                            ? 'orange'
                            : 'yellow'
                        }-300 border border-${
                          pattern.synthesizedData.severity === 'critical' ||
                          pattern.synthesizedData.severity === 'high'
                            ? 'red'
                            : pattern.synthesizedData.severity === 'medium'
                            ? 'orange'
                            : 'yellow'
                        }-500/30`}
                      >
                        {pattern.synthesizedData.severity} severity
                      </span>
                    )}
                  </div>
                )}

                {pattern.type === 'workflow' && (
                  <div>
                    <p className="font-medium mb-2">{pattern.synthesizedData.activityName}</p>
                    {pattern.synthesizedData.tasks && (
                      <div className="ml-3 text-xs text-zinc-400">
                        {pattern.synthesizedData.tasks.map((task: any, idx: number) => (
                          <div key={idx} className="mb-1">
                            • {task.name} ({task.operations.length} operations)
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {pattern.type === 'persona_update' && (
                  <div>
                    <span className="text-zinc-500">{pattern.synthesizedData.field}: </span>
                    {pattern.synthesizedData.value}
                  </div>
                )}
              </div>
            </div>

            <div className="mb-3">
              <h4 className="text-xs font-medium text-zinc-400 mb-2">
                individual extractions ({pattern.extractionIds.length}):
              </h4>
              <div className="space-y-2">
                {extractions
                  .filter((e) => pattern.extractionIds.includes(e.id))
                  .map((extraction) => {
                    const isEditing = editingExtractionId === extraction.id;
                    return (
                      <div
                        key={extraction.id}
                        className="p-2 bg-zinc-800 border border-zinc-700 text-xs"
                      >
                        {isEditing ? (
                          <div className="space-y-2">
                            {pattern.type === 'insight' && (
                              <>
                                <textarea
                                  value={editData.content || ''}
                                  onChange={(e) =>
                                    setEditData({ ...editData, content: e.target.value })
                                  }
                                  className="w-full bg-zinc-900 border border-zinc-600 px-2 py-1 text-xs text-zinc-200 focus:outline-none focus:border-zinc-500 resize-none"
                                  rows={2}
                                />
                                <div className="flex gap-2">
                                  <select
                                    value={editData.severity || 'low'}
                                    onChange={(e) =>
                                      setEditData({ ...editData, severity: e.target.value })
                                    }
                                    className="bg-zinc-900 border border-zinc-600 px-2 py-1 text-xs text-zinc-200"
                                  >
                                    <option value="low">low</option>
                                    <option value="medium">medium</option>
                                    <option value="high">high</option>
                                    <option value="critical">critical</option>
                                  </select>
                                  <button
                                    onClick={() => handleSaveEdit(extraction.id)}
                                    className="px-2 py-1 bg-blue-600 hover:bg-blue-700 text-white text-xs"
                                  >
                                    save
                                  </button>
                                  <button
                                    onClick={handleCancelEdit}
                                    className="px-2 py-1 bg-zinc-700 hover:bg-zinc-600 text-zinc-300 text-xs"
                                  >
                                    cancel
                                  </button>
                                </div>
                              </>
                            )}
                          </div>
                        ) : (
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              {pattern.type === 'insight' && (
                                <p className="text-zinc-300">{extraction.data.content}</p>
                              )}
                              {pattern.type === 'workflow' && (
                                <p className="text-zinc-300">{extraction.data.activityName}</p>
                              )}
                              {pattern.type === 'persona_update' && (
                                <p className="text-zinc-300">{extraction.data.value}</p>
                              )}
                            </div>
                            <button
                              onClick={() => handleEditExtraction(extraction)}
                              className="ml-2 px-2 py-0.5 text-blue-400 hover:text-blue-300 text-xs"
                            >
                              edit
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
              </div>
            </div>

            <div>
              <h4 className="text-xs font-medium text-zinc-400 mb-2">
                mentioned in {pattern.sessionCount} sessions:
              </h4>
              <div className="space-y-1">
                {pattern.sessions.map((session) => (
                  <div key={session.sessionId} className="text-xs text-zinc-500">
                    • Session {session.sessionId.substring(0, 8)}... ({session.count} times)
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-3 text-xs text-zinc-600">
              {pattern.extractionIds.length} total extractions will be promoted
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Strong Patterns */}
      {strongPatterns.length > 0 && (
        <div>
          <h2 className="text-sm font-medium text-zinc-300 mb-3">
            ■■■ strong patterns (3+ sessions)
          </h2>
          <p className="text-xs text-zinc-500 mb-3">
            These themes appeared in most sessions - high confidence findings
          </p>
          {strongPatterns.map(renderPattern)}
        </div>
      )}

      {/* Moderate Patterns */}
      {moderatePatterns.length > 0 && (
        <div>
          <h2 className="text-sm font-medium text-zinc-300 mb-3">
            ■■□ moderate patterns (2 sessions)
          </h2>
          <p className="text-xs text-zinc-500 mb-3">
            Mentioned by multiple participants but less frequent
          </p>
          {moderatePatterns.map(renderPattern)}
        </div>
      )}

      {/* Weak Patterns */}
      {weakPatterns.length > 0 && (
        <div>
          <h2 className="text-sm font-medium text-zinc-300 mb-3">
            ■□□ unique observations (1 session)
          </h2>
          <p className="text-xs text-zinc-500 mb-3">
            Mentioned only once - may be outliers or edge cases
          </p>
          {weakPatterns.map(renderPattern)}
        </div>
      )}

      {patterns.length === 0 && (
        <div className="bg-[#0a0a0a] border border-zinc-700 p-8 text-center">
          <p className="text-sm text-zinc-400">no patterns found</p>
          <p className="text-xs text-zinc-600 mt-1">
            try analyzing more sessions or adjusting synthesis settings
          </p>
        </div>
      )}

      {showDiffPreview && (
        <DiffPreview
          extractions={previewExtractions}
          onClose={() => {
            setShowDiffPreview(false);
            setCurrentPattern(null);
            setPreviewExtractions([]);
          }}
          onConfirm={handleConfirmPromotion}
        />
      )}
    </div>
  );
};
