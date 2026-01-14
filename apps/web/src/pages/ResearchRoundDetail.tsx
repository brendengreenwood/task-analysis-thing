import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Calendar, Sparkles, Loader2, FileText, Package } from 'lucide-react';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { useStore } from '../store/useStore';
import { useResearchRoundStore } from '../store/researchRoundStore';
import { SynthesisView } from '../components/synthesis/SynthesisView';

export const ResearchRoundDetail: React.FC = () => {
  const { projectId, roundId } = useParams();
  const navigate = useNavigate();
  const { projects } = useStore();
  const { fetchRound } = useResearchRoundStore();

  const [round, setRound] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [synthesisData, setSynthesisData] = useState<any>(null);
  const [synthesizing, setSynthesizing] = useState(false);
  const [activeTab, setActiveTab] = useState<'sessions' | 'synthesis'>('sessions');

  const currentProject = projects.find((p) => p.id === projectId);

  useEffect(() => {
    if (!projectId || !roundId) {
      navigate('/');
      return;
    }

    loadRound();
  }, [projectId, roundId, navigate]);

  const loadRound = async () => {
    if (!roundId) return;

    setLoading(true);
    try {
      const data = await fetchRound(roundId);
      setRound(data);
    } catch (error) {
      console.error('Failed to load round:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSynthesize = async () => {
    if (!roundId) return;

    setSynthesizing(true);
    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL || 'http://localhost:4111'}/api/research-rounds/${roundId}/synthesis`
      );

      if (!response.ok) throw new Error('Failed to synthesize');

      const data = await response.json();
      setSynthesisData(data);
      setActiveTab('synthesis');
    } catch (error) {
      console.error('Failed to synthesize:', error);
    } finally {
      setSynthesizing(false);
    }
  };

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <p className="text-sm text-zinc-500">loading round...</p>
      </div>
    );
  }

  if (!round) {
    return (
      <div className="flex items-center justify-center py-12">
        <p className="text-sm text-zinc-500">round not found</p>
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
            { label: 'research rounds', href: `/projects/${projectId}/research-rounds` },
            { label: round.name },
          ]}
        />
      )}

      {/* Header */}
      <div className="bg-[#0a0a0a] border border-zinc-700 p-4 mb-4">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <h1 className="text-lg font-medium text-zinc-200 mb-1">{round.name}</h1>
            {round.description && (
              <p className="text-sm text-zinc-400 mb-2">{round.description}</p>
            )}

            <div className="flex items-center gap-4 text-xs text-zinc-500">
              <span className="flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                {formatDate(round.createdAt)}
              </span>
              <span className="flex items-center gap-1">
                <FileText className="w-3 h-3" />
                {round.sessions?.length || 0} sessions
              </span>
              <span className="flex items-center gap-1">
                <Package className="w-3 h-3" />
                {round.extractionCount || 0} staged extractions
              </span>
            </div>
          </div>

          <button
            onClick={handleSynthesize}
            disabled={synthesizing || (round.extractionCount || 0) === 0}
            className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 disabled:bg-purple-800 text-sm text-white transition-colors"
          >
            {synthesizing ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            {synthesizing ? 'synthesizing...' : 'synthesize patterns'}
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-zinc-700 mb-4">
        <div className="flex gap-4">
          <button
            onClick={() => setActiveTab('sessions')}
            className={`px-3 py-2 text-sm transition-colors border-b-2 ${
              activeTab === 'sessions'
                ? 'border-blue-500 text-zinc-200'
                : 'border-transparent text-zinc-500 hover:text-zinc-400'
            }`}
          >
            sessions ({round.sessions?.length || 0})
          </button>
          <button
            onClick={() => setActiveTab('synthesis')}
            className={`px-3 py-2 text-sm transition-colors border-b-2 ${
              activeTab === 'synthesis'
                ? 'border-purple-500 text-zinc-200'
                : 'border-transparent text-zinc-500 hover:text-zinc-400'
            }`}
          >
            synthesis
            {synthesisData && ` (${synthesisData.patterns?.length || 0} patterns)`}
          </button>
        </div>
      </div>

      {/* Content */}
      {activeTab === 'sessions' && (
        <div>
          {round.sessions && round.sessions.length > 0 ? (
            <div className="space-y-2">
              {round.sessions.map((session: any) => (
                <Link
                  key={session.id}
                  to={`/projects/${projectId}/sessions/${session.id}`}
                  className="block bg-[#0a0a0a] border border-zinc-700 p-4 hover:border-zinc-600 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-sm text-zinc-300">
                          {session.type?.replace('_', ' ')}
                        </span>
                        {session.participantName && (
                          <span className="text-xs text-zinc-500">
                            • {session.participantName}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-zinc-500">
                        {formatDate(new Date(session.date))}
                      </p>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="bg-[#0a0a0a] border border-zinc-700 p-8 text-center">
              <p className="text-sm text-zinc-400 mb-2">no sessions in this round yet</p>
              <p className="text-xs text-zinc-600">
                add sessions to this round to analyze them together
              </p>
            </div>
          )}
        </div>
      )}

      {activeTab === 'synthesis' && (
        <div>
          {synthesisData ? (
            <SynthesisView
              patterns={synthesisData.patterns}
              roundId={roundId!}
              onRefresh={loadRound}
            />
          ) : (
            <div className="bg-[#0a0a0a] border border-zinc-700 p-8 text-center">
              <Sparkles className="w-8 h-8 text-zinc-600 mx-auto mb-3" />
              <p className="text-sm text-zinc-400 mb-2">ready to synthesize</p>
              <p className="text-xs text-zinc-600 mb-4">
                click "synthesize patterns" to find common themes across all sessions
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
