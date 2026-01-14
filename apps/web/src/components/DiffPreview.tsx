import React from 'react';
import { Plus, Edit, AlertCircle } from 'lucide-react';
import { StagedExtraction } from '../store/stagedExtractionStore';

interface DiffPreviewProps {
  extractions: StagedExtraction[];
  onClose: () => void;
  onConfirm: () => void;
}

export const DiffPreview: React.FC<DiffPreviewProps> = ({ extractions, onClose, onConfirm }) => {
  const groupByType = extractions.reduce((acc, extraction) => {
    if (!acc[extraction.type]) acc[extraction.type] = [];
    acc[extraction.type].push(extraction);
    return acc;
  }, {} as Record<string, StagedExtraction[]>);

  const typeLabels: Record<string, string> = {
    insight: 'Insights',
    workflow: 'Workflows',
    persona_update: 'Persona Updates',
    belief: 'Beliefs',
    vocabulary: 'Vocabulary',
  };

  const renderDiffItem = (extraction: StagedExtraction) => {
    const isUpdate = extraction.type === 'persona_update';

    return (
      <div key={extraction.id} className="flex items-start gap-2 p-2 bg-zinc-900 border border-zinc-700 mb-2">
        <div className="mt-0.5">
          {isUpdate ? (
            <Edit className="w-3 h-3 text-yellow-400" />
          ) : (
            <Plus className="w-3 h-3 text-green-400" />
          )}
        </div>
        <div className="flex-1 text-xs">
          {extraction.type === 'insight' && (
            <div>
              <span className="text-zinc-400">[{extraction.data.insightType}]</span>
              <span className="text-zinc-300 ml-2">{extraction.data.content}</span>
              {extraction.data.severity && (
                <span className="ml-2 px-1 py-0.5 bg-red-500/20 text-red-300 text-[10px]">
                  {extraction.data.severity}
                </span>
              )}
            </div>
          )}

          {extraction.type === 'workflow' && (
            <div>
              <span className="text-zinc-300">{extraction.data.activityName}</span>
              {extraction.data.tasks && (
                <span className="text-zinc-500 ml-2">
                  ({extraction.data.tasks.length} tasks)
                </span>
              )}
            </div>
          )}

          {extraction.type === 'persona_update' && (
            <div>
              <span className="text-yellow-400">[UPDATE]</span>
              <span className="text-zinc-400 ml-2">{extraction.data.field}:</span>
              <span className="text-zinc-300 ml-1">{extraction.data.value}</span>
            </div>
          )}

          {extraction.type === 'belief' && (
            <div>
              <span className="text-zinc-400">Believes:</span>
              <span className="text-zinc-300 ml-1">{extraction.data.belief}</span>
            </div>
          )}

          {extraction.type === 'vocabulary' && (
            <div>
              <span className="text-zinc-400">"{extraction.data.userTerm}"</span>
              <span className="text-zinc-500 mx-1">→</span>
              <span className="text-zinc-300">{extraction.data.systemTerm}</span>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
      <div className="bg-[#0a0a0a] border border-zinc-700 max-w-2xl w-full mx-4 max-h-[80vh] flex flex-col">
        <div className="border-b border-zinc-700 px-5 py-3">
          <h2 className="text-sm font-medium text-zinc-300">review changes</h2>
          <p className="text-xs text-zinc-500 mt-1">
            {extractions.length} extraction{extractions.length !== 1 ? 's' : ''} will be promoted to master data
          </p>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          <div className="mb-4 p-3 bg-blue-500/10 border border-blue-500/30">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-blue-400 mt-0.5 flex-shrink-0" />
              <div className="text-xs text-blue-300">
                <p className="font-medium mb-1">This action will modify your master data</p>
                <p className="text-blue-400">
                  New entities will be created and existing ones may be updated. This action cannot be undone.
                </p>
              </div>
            </div>
          </div>

          {Object.entries(groupByType).map(([type, items]) => (
            <div key={type} className="mb-4">
              <h3 className="text-xs font-medium text-zinc-400 mb-2 uppercase">
                {typeLabels[type]} ({items.length})
              </h3>
              {items.map(renderDiffItem)}
            </div>
          ))}
        </div>

        <div className="border-t border-zinc-700 px-5 py-3 flex items-center justify-between">
          <div className="text-xs text-zinc-500">
            <span className="inline-flex items-center gap-1 mr-3">
              <Plus className="w-3 h-3 text-green-400" />
              {extractions.filter(e => e.type !== 'persona_update').length} new
            </span>
            <span className="inline-flex items-center gap-1">
              <Edit className="w-3 h-3 text-yellow-400" />
              {extractions.filter(e => e.type === 'persona_update').length} updates
            </span>
          </div>

          <div className="flex gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm text-zinc-400 hover:text-zinc-300 transition-colors"
            >
              cancel
            </button>
            <button
              onClick={onConfirm}
              className="px-4 py-2 bg-green-600 hover:bg-green-700 text-sm text-white transition-colors"
            >
              confirm promotion
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
