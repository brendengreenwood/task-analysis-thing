import React, { useEffect } from 'react';
import { Trash2, CheckCircle, Edit2 } from 'lucide-react';
import { useStagedExtractionStore, StagedExtraction } from '../../store/stagedExtractionStore';

interface StagedExtractionsPanelProps {
  sessionId: string;
}

export const StagedExtractionsPanel: React.FC<StagedExtractionsPanelProps> = ({ sessionId }) => {
  const { extractions, loading, fetchExtractionsBySession, deleteExtraction, promoteExtraction } = useStagedExtractionStore();

  useEffect(() => {
    fetchExtractionsBySession(sessionId);
  }, [sessionId, fetchExtractionsBySession]);

  const handlePromote = async (extractionId: string) => {
    try {
      await promoteExtraction(extractionId);
      // TODO: Show success notification
      console.log('Extraction promoted successfully');
    } catch (error) {
      console.error('Failed to promote extraction:', error);
      // TODO: Show error notification
    }
  };

  const handleDelete = async (extractionId: string) => {
    if (!confirm('Delete this staged extraction?')) return;

    try {
      await deleteExtraction(extractionId);
    } catch (error) {
      console.error('Failed to delete extraction:', error);
    }
  };

  const groupedExtractions = extractions.reduce((acc, extraction) => {
    const type = extraction.type;
    if (!acc[type]) acc[type] = [];
    acc[type].push(extraction);
    return acc;
  }, {} as Record<string, StagedExtraction[]>);

  const typeLabels: Record<string, string> = {
    insight: 'Pain Points & Insights',
    workflow: 'Workflows',
    persona_update: 'Persona Updates',
    belief: 'Beliefs',
    vocabulary: 'Vocabulary',
  };

  const typeIcons: Record<string, string> = {
    insight: '💡',
    workflow: '⚙️',
    persona_update: '👤',
    belief: '🧠',
    vocabulary: '📚',
  };

  const getSeverityColor = (severity?: string) => {
    const colors: Record<string, string> = {
      low: 'yellow',
      medium: 'orange',
      high: 'red',
      critical: 'red',
    };
    return colors[severity || 'low'] || 'zinc';
  };

  const renderExtraction = (extraction: StagedExtraction) => {
    const isAccepted = extraction.status === 'accepted';

    return (
      <div
        key={extraction.id}
        className={`border p-3 mb-2 ${
          isAccepted ? 'border-green-500/30 bg-green-500/10' : 'border-zinc-700 bg-zinc-900'
        }`}
      >
        <div className="flex items-start justify-between mb-2">
          <div className="flex-1">
            {extraction.type === 'insight' && (
              <>
                <div className="flex items-center gap-2 mb-1">
                  {extraction.data.severity && (
                    <span
                      className={`px-1.5 py-0.5 text-xs font-medium bg-${getSeverityColor(
                        extraction.data.severity
                      )}-500/20 text-${getSeverityColor(extraction.data.severity)}-300 border border-${getSeverityColor(
                        extraction.data.severity
                      )}-500/30`}
                    >
                      {extraction.data.severity}
                    </span>
                  )}
                  <span className="text-xs text-zinc-500">{extraction.data.insightType}</span>
                </div>
                <p className="text-sm text-zinc-300">{extraction.data.content}</p>
              </>
            )}

            {extraction.type === 'workflow' && (
              <>
                <p className="text-sm font-medium text-zinc-200 mb-1">
                  {extraction.data.activityName}
                </p>
                {extraction.data.tasks && extraction.data.tasks.length > 0 && (
                  <div className="text-xs text-zinc-400 ml-3">
                    {extraction.data.tasks.map((task, idx) => (
                      <div key={idx} className="mb-1">
                        • {task.name} ({task.operations.length} ops)
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}

            {extraction.type === 'persona_update' && (
              <p className="text-sm text-zinc-300">
                <span className="text-xs text-zinc-500">{extraction.data.field}: </span>
                {extraction.data.value}
              </p>
            )}

            {extraction.type === 'belief' && (
              <>
                <p className="text-sm text-zinc-300 mb-1">
                  <span className="text-xs text-zinc-500">Believes: </span>
                  {extraction.data.belief}
                </p>
                {extraction.data.reality && (
                  <p className="text-sm text-zinc-400">
                    <span className="text-xs text-zinc-500">Reality: </span>
                    {extraction.data.reality}
                  </p>
                )}
              </>
            )}

            {extraction.type === 'vocabulary' && (
              <p className="text-sm text-zinc-300">
                <span className="text-zinc-400">"{extraction.data.userTerm}"</span> →{' '}
                {extraction.data.systemTerm}
              </p>
            )}

            {extraction.sourceText && (
              <div className="mt-2 p-2 bg-zinc-800 border-l-2 border-zinc-600">
                <p className="text-xs text-zinc-400 italic">"{extraction.sourceText}"</p>
              </div>
            )}
          </div>

          <div className="flex items-center gap-1 ml-3">
            {!isAccepted ? (
              <>
                <button
                  onClick={() => handlePromote(extraction.id)}
                  className="p-1 text-green-400 hover:text-green-300 transition-colors"
                  title="Promote to master data"
                >
                  <CheckCircle className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleDelete(extraction.id)}
                  className="p-1 text-red-400 hover:text-red-300 transition-colors"
                  title="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </>
            ) : (
              <div className="flex items-center gap-1 text-xs text-green-400">
                <CheckCircle className="w-3 h-3" />
                promoted
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <p className="text-sm text-zinc-500">loading staged extractions...</p>
      </div>
    );
  }

  if (extractions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <p className="text-sm text-zinc-500 mb-2">no staged extractions yet</p>
        <p className="text-xs text-zinc-600">
          use the AI assistant to analyze transcript and create extractions
        </p>
      </div>
    );
  }

  return (
    <div className="p-4 overflow-y-auto">
      <div className="mb-4 flex items-center justify-between">
        <p className="text-xs text-zinc-500">{extractions.length} staged extractions</p>
        <p className="text-xs text-zinc-600">review and promote to master data</p>
      </div>

      {Object.entries(groupedExtractions).map(([type, items]) => (
        <div key={type} className="mb-6">
          <h3 className="text-sm font-medium text-zinc-300 mb-3">
            {typeIcons[type]} {typeLabels[type]} ({items.length})
          </h3>
          {items.map(renderExtraction)}
        </div>
      ))}
    </div>
  );
};
