import React, { useState } from 'react';
import { CheckCircle, ChevronDown, ChevronRight, X } from 'lucide-react';
import { useStagedExtractionStore } from '../../store/stagedExtractionStore';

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
  const { promoteExtraction } = useStagedExtractionStore();

  const togglePattern = (patternId: string) => {
    const newExpanded = new Set(expandedPatterns);
    if (newExpanded.has(patternId)) {
      newExpanded.delete(patternId);
    } else {
      newExpanded.add(patternId);
    }
    setExpandedPatterns(newExpanded);
  };

  const handlePromotePattern = async (pattern: Pattern) => {
    try {
      // Promote all extractions in this pattern
      for (const extractionId of pattern.extractionIds) {
        await promoteExtraction(extractionId);
      }

      // Refresh to update UI
      onRefresh();
    } catch (error) {
      console.error('Failed to promote pattern:', error);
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
                handlePromotePattern(pattern);
              }}
              className="flex items-center gap-1 px-3 py-1 bg-green-600/20 text-green-300 border border-green-500/30 hover:bg-green-600/30 text-xs transition-colors"
            >
              <CheckCircle className="w-3 h-3" />
              promote all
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
    </div>
  );
};
