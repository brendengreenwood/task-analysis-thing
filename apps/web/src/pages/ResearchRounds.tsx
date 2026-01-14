import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Plus, Users, Calendar, CheckCircle, Loader2 } from 'lucide-react';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { useStore } from '../store/useStore';
import { useResearchRoundStore } from '../store/researchRoundStore';

export const ResearchRounds: React.FC = () => {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { projects } = useStore();
  const { rounds, loading, fetchRounds, createRound } = useResearchRoundStore();

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newRoundName, setNewRoundName] = useState('');
  const [newRoundDescription, setNewRoundDescription] = useState('');
  const [creating, setCreating] = useState(false);

  const currentProject = projects.find((p) => p.id === projectId);

  useEffect(() => {
    if (!projectId) {
      navigate('/');
      return;
    }

    fetchRounds(projectId);
  }, [projectId, navigate, fetchRounds]);

  const handleCreate = async () => {
    if (!projectId || !newRoundName.trim()) return;

    setCreating(true);
    try {
      const round = await createRound(projectId, {
        name: newRoundName,
        description: newRoundDescription || undefined,
      });

      setShowCreateForm(false);
      setNewRoundName('');
      setNewRoundDescription('');

      // Navigate to the new round
      navigate(`/projects/${projectId}/research-rounds/${round.id}`);
    } catch (error) {
      console.error('Failed to create round:', error);
    } finally {
      setCreating(false);
    }
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      active: 'blue',
      synthesizing: 'yellow',
      complete: 'green',
    };
    return colors[status] || 'zinc';
  };

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  if (!currentProject) {
    return (
      <div className="flex items-center justify-center py-12">
        <p className="text-sm text-zinc-500">project not found</p>
      </div>
    );
  }

  return (
    <div>
      {currentProject && (
        <Breadcrumbs
          items={[
            { label: 'projects', href: '/' },
            { label: currentProject.name, href: `/projects/${currentProject.id}` },
            { label: 'research rounds' },
          ]}
        />
      )}

      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-medium text-zinc-200">research rounds</h1>
          <p className="text-sm text-zinc-500 mt-1">
            batch and synthesize research sessions
          </p>
        </div>

        <button
          onClick={() => setShowCreateForm(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-sm text-white transition-colors"
        >
          <Plus className="w-4 h-4" />
          new round
        </button>
      </div>

      {/* Create form modal */}
      {showCreateForm && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="bg-[#0a0a0a] border border-zinc-700 max-w-md w-full mx-4">
            <div className="border-b border-zinc-700 px-5 py-3">
              <h2 className="text-sm font-medium text-zinc-300">new research round</h2>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">name *</label>
                <input
                  type="text"
                  value={newRoundName}
                  onChange={(e) => setNewRoundName(e.target.value)}
                  placeholder="Media Analyst Discovery - Jan 2025"
                  className="w-full bg-zinc-900 border border-zinc-700 px-3 py-2 text-sm text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-zinc-600"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-xs text-zinc-400 mb-1">description</label>
                <textarea
                  value={newRoundDescription}
                  onChange={(e) => setNewRoundDescription(e.target.value)}
                  placeholder="Understanding workflows and pain points..."
                  rows={3}
                  className="w-full bg-zinc-900 border border-zinc-700 px-3 py-2 text-sm text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-zinc-600 resize-none"
                />
              </div>

              <div className="flex gap-2 justify-end pt-2">
                <button
                  onClick={() => {
                    setShowCreateForm(false);
                    setNewRoundName('');
                    setNewRoundDescription('');
                  }}
                  className="px-4 py-2 text-sm text-zinc-400 hover:text-zinc-300 transition-colors"
                  disabled={creating}
                >
                  cancel
                </button>
                <button
                  onClick={handleCreate}
                  disabled={creating || !newRoundName.trim()}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 text-sm text-white transition-colors flex items-center gap-2"
                >
                  {creating && <Loader2 className="w-3 h-3 animate-spin" />}
                  create round
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Rounds list */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <p className="text-sm text-zinc-500">loading rounds...</p>
        </div>
      ) : rounds.length === 0 ? (
        <div className="bg-[#0a0a0a] border border-zinc-700 p-8 text-center">
          <p className="text-sm text-zinc-400 mb-2">no research rounds yet</p>
          <p className="text-xs text-zinc-600">
            create a round to batch related sessions and synthesize findings
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {rounds.map((round) => (
            <Link
              key={round.id}
              to={`/projects/${projectId}/research-rounds/${round.id}`}
              className="block bg-[#0a0a0a] border border-zinc-700 p-4 hover:border-zinc-600 transition-colors"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="text-sm font-medium text-zinc-200">{round.name}</h3>
                    <span
                      className={`px-1.5 py-0.5 text-xs font-medium bg-${getStatusColor(
                        round.status
                      )}-500/20 text-${getStatusColor(round.status)}-300 border border-${getStatusColor(
                        round.status
                      )}-500/30`}
                    >
                      {round.status}
                    </span>
                  </div>

                  {round.description && (
                    <p className="text-xs text-zinc-400 mb-2">{round.description}</p>
                  )}

                  <div className="flex items-center gap-4 text-xs text-zinc-500">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {formatDate(round.createdAt)}
                    </span>
                    {round.status === 'complete' && round.completedAt && (
                      <span className="flex items-center gap-1">
                        <CheckCircle className="w-3 h-3" />
                        completed {formatDate(round.completedAt)}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};
