import React, { useEffect, useState } from 'react';
import { Trash2, CheckCircle, Edit2, Save, X } from 'lucide-react';
import { useStagedExtractionStore, StagedExtraction } from '../../store/stagedExtractionStore';

interface StagedExtractionsPanelProps {
  sessionId: string;
}

export const StagedExtractionsPanel: React.FC<StagedExtractionsPanelProps> = ({ sessionId }) => {
  const { extractions, loading, fetchExtractionsBySession, deleteExtraction, promoteExtraction, updateExtraction } = useStagedExtractionStore();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editData, setEditData] = useState<any>(null);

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

  const handleEdit = (extraction: StagedExtraction) => {
    setEditingId(extraction.id);
    setEditData({ ...extraction.data });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditData(null);
  };

  const handleSaveEdit = async (extractionId: string) => {
    try {
      await updateExtraction(extractionId, { data: editData });
      setEditingId(null);
      setEditData(null);
    } catch (error) {
      console.error('Failed to update extraction:', error);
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
    const isEditing = editingId === extraction.id;

    return (
      <div
        key={extraction.id}
        className={`border p-3 mb-2 ${
          isAccepted ? 'border-green-500/30 bg-green-500/10' : 'border-zinc-700 bg-zinc-900'
        }`}
      >
        <div className="flex items-start justify-between mb-2">
          <div className="flex-1">
            {isEditing ? (
              // Edit form
              <div className="space-y-2">
                {extraction.type === 'insight' && (
                  <>
                    <textarea
                      value={editData.content || ''}
                      onChange={(e) => setEditData({ ...editData, content: e.target.value })}
                      className="w-full bg-zinc-800 border border-zinc-600 px-2 py-1 text-sm text-zinc-200 focus:outline-none focus:border-zinc-500 resize-none"
                      rows={3}
                      placeholder="Insight content..."
                    />
                    <div className="flex gap-2">
                      <select
                        value={editData.insightType || 'observation'}
                        onChange={(e) => setEditData({ ...editData, insightType: e.target.value })}
                        className="bg-zinc-800 border border-zinc-600 px-2 py-1 text-xs text-zinc-200 focus:outline-none focus:border-zinc-500"
                      >
                        <option value="observation">observation</option>
                        <option value="pattern">pattern</option>
                        <option value="quote">quote</option>
                        <option value="pain_point">pain point</option>
                      </select>
                      <select
                        value={editData.severity || 'low'}
                        onChange={(e) => setEditData({ ...editData, severity: e.target.value })}
                        className="bg-zinc-800 border border-zinc-600 px-2 py-1 text-xs text-zinc-200 focus:outline-none focus:border-zinc-500"
                      >
                        <option value="low">low</option>
                        <option value="medium">medium</option>
                        <option value="high">high</option>
                        <option value="critical">critical</option>
                      </select>
                    </div>
                  </>
                )}

                {extraction.type === 'workflow' && (
                  <input
                    type="text"
                    value={editData.activityName || ''}
                    onChange={(e) => setEditData({ ...editData, activityName: e.target.value })}
                    className="w-full bg-zinc-800 border border-zinc-600 px-2 py-1 text-sm text-zinc-200 focus:outline-none focus:border-zinc-500"
                    placeholder="Activity name..."
                  />
                )}

                {extraction.type === 'persona_update' && (
                  <input
                    type="text"
                    value={editData.value || ''}
                    onChange={(e) => setEditData({ ...editData, value: e.target.value })}
                    className="w-full bg-zinc-800 border border-zinc-600 px-2 py-1 text-sm text-zinc-200 focus:outline-none focus:border-zinc-500"
                    placeholder="Value..."
                  />
                )}

                {extraction.type === 'belief' && (
                  <>
                    <input
                      type="text"
                      value={editData.belief || ''}
                      onChange={(e) => setEditData({ ...editData, belief: e.target.value })}
                      className="w-full bg-zinc-800 border border-zinc-600 px-2 py-1 text-sm text-zinc-200 focus:outline-none focus:border-zinc-500"
                      placeholder="Belief..."
                    />
                    <input
                      type="text"
                      value={editData.reality || ''}
                      onChange={(e) => setEditData({ ...editData, reality: e.target.value })}
                      className="w-full bg-zinc-800 border border-zinc-600 px-2 py-1 text-sm text-zinc-200 focus:outline-none focus:border-zinc-500"
                      placeholder="Reality..."
                    />
                  </>
                )}

                {extraction.type === 'vocabulary' && (
                  <>
                    <input
                      type="text"
                      value={editData.userTerm || ''}
                      onChange={(e) => setEditData({ ...editData, userTerm: e.target.value })}
                      className="w-full bg-zinc-800 border border-zinc-600 px-2 py-1 text-sm text-zinc-200 focus:outline-none focus:border-zinc-500"
                      placeholder="User term..."
                    />
                    <input
                      type="text"
                      value={editData.systemTerm || ''}
                      onChange={(e) => setEditData({ ...editData, systemTerm: e.target.value })}
                      className="w-full bg-zinc-800 border border-zinc-600 px-2 py-1 text-sm text-zinc-200 focus:outline-none focus:border-zinc-500"
                      placeholder="System term..."
                    />
                  </>
                )}
              </div>
            ) : (
              // Display view
              <>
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
              </>
            )}
          </div>

          <div className="flex items-center gap-1 ml-3">
            {isEditing ? (
              <>
                <button
                  onClick={() => handleSaveEdit(extraction.id)}
                  className="p-1 text-blue-400 hover:text-blue-300 transition-colors"
                  title="Save"
                >
                  <Save className="w-4 h-4" />
                </button>
                <button
                  onClick={handleCancelEdit}
                  className="p-1 text-zinc-400 hover:text-zinc-300 transition-colors"
                  title="Cancel"
                >
                  <X className="w-4 h-4" />
                </button>
              </>
            ) : !isAccepted ? (
              <>
                <button
                  onClick={() => handleEdit(extraction)}
                  className="p-1 text-blue-400 hover:text-blue-300 transition-colors"
                  title="Edit"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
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
