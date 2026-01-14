import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Calendar, Sparkles, Loader2, FileText, Package, Plus, X, Download } from 'lucide-react';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { useStore } from '../store/useStore';
import { useResearchRoundStore } from '../store/researchRoundStore';
import { useSessionStore } from '../store/sessionStore';
import { SynthesisView } from '../components/synthesis/SynthesisView';

export const ResearchRoundDetail: React.FC = () => {
  const { projectId, roundId } = useParams();
  const navigate = useNavigate();
  const { projects } = useStore();
  const { fetchRound, linkSession, unlinkSession } = useResearchRoundStore();
  const { sessions, fetchSessions } = useSessionStore();

  const [round, setRound] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [synthesisData, setSynthesisData] = useState<any>(null);
  const [synthesizing, setSynthesizing] = useState(false);
  const [activeTab, setActiveTab] = useState<'sessions' | 'synthesis'>('sessions');
  const [showAddSessionModal, setShowAddSessionModal] = useState(false);
  const [linkingSession, setLinkingSession] = useState<string | null>(null);

  const currentProject = projects.find((p) => p.id === projectId);

  useEffect(() => {
    if (!projectId || !roundId) {
      navigate('/');
      return;
    }

    loadRound();
    if (projectId) {
      fetchSessions(projectId);
    }
  }, [projectId, roundId, navigate, fetchSessions]);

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

  const handleLinkSession = async (sessionId: string) => {
    if (!roundId) return;

    setLinkingSession(sessionId);
    try {
      await linkSession(roundId, sessionId);
      await loadRound(); // Reload to show updated session list
      setShowAddSessionModal(false);
    } catch (error) {
      console.error('Failed to link session:', error);
    } finally {
      setLinkingSession(null);
    }
  };

  const handleUnlinkSession = async (sessionId: string) => {
    if (!roundId) return;
    if (!confirm('Remove this session from the round?')) return;

    try {
      await unlinkSession(roundId, sessionId);
      await loadRound(); // Reload to show updated session list
    } catch (error) {
      console.error('Failed to unlink session:', error);
    }
  };

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const handleExportSynthesis = () => {
    if (!synthesisData || !round) return;

    const { patterns } = synthesisData;

    // Generate markdown summary
    let markdown = `# ${round.name}\n\n`;

    if (round.description) {
      markdown += `${round.description}\n\n`;
    }

    markdown += `**Date:** ${formatDate(round.createdAt)}\n`;
    markdown += `**Sessions Analyzed:** ${round.sessions?.length || 0}\n`;
    markdown += `**Total Patterns Found:** ${patterns.length}\n\n`;

    markdown += `---\n\n`;

    // Strong patterns
    const strongPatterns = patterns.filter((p: any) => p.confidence === 'strong');
    if (strongPatterns.length > 0) {
      markdown += `## ■■■ Strong Patterns (${strongPatterns.length})\n\n`;
      markdown += `*High confidence - mentioned in 3+ sessions*\n\n`;
      strongPatterns.forEach((pattern: any, idx: number) => {
        markdown += `### ${idx + 1}. ${pattern.name}\n\n`;
        markdown += `**Type:** ${pattern.type}\n`;
        markdown += `**Sessions:** ${pattern.sessionCount}\n`;
        markdown += `**Extractions:** ${pattern.extractionIds.length}\n\n`;

        if (pattern.type === 'insight') {
          markdown += `**Content:** ${pattern.synthesizedData.content}\n\n`;
          if (pattern.synthesizedData.severity) {
            markdown += `**Severity:** ${pattern.synthesizedData.severity}\n\n`;
          }
        } else if (pattern.type === 'workflow') {
          markdown += `**Activity:** ${pattern.synthesizedData.activityName}\n\n`;
        } else if (pattern.type === 'persona_update') {
          markdown += `**Field:** ${pattern.synthesizedData.field}\n`;
          markdown += `**Value:** ${pattern.synthesizedData.value}\n\n`;
        }

        markdown += `---\n\n`;
      });
    }

    // Moderate patterns
    const moderatePatterns = patterns.filter((p: any) => p.confidence === 'moderate');
    if (moderatePatterns.length > 0) {
      markdown += `## ■■□ Moderate Patterns (${moderatePatterns.length})\n\n`;
      markdown += `*Moderate confidence - mentioned in 2 sessions*\n\n`;
      moderatePatterns.forEach((pattern: any, idx: number) => {
        markdown += `### ${idx + 1}. ${pattern.name}\n\n`;
        markdown += `**Type:** ${pattern.type}\n`;
        markdown += `**Sessions:** ${pattern.sessionCount}\n\n`;

        if (pattern.type === 'insight') {
          markdown += `${pattern.synthesizedData.content}\n\n`;
        } else if (pattern.type === 'workflow') {
          markdown += `${pattern.synthesizedData.activityName}\n\n`;
        }

        markdown += `---\n\n`;
      });
    }

    // Weak patterns
    const weakPatterns = patterns.filter((p: any) => p.confidence === 'weak');
    if (weakPatterns.length > 0) {
      markdown += `## ■□□ Unique Observations (${weakPatterns.length})\n\n`;
      markdown += `*Single mention - may be outliers or edge cases*\n\n`;
      weakPatterns.forEach((pattern: any, idx: number) => {
        markdown += `- ${pattern.name}\n`;
      });
      markdown += `\n`;
    }

    markdown += `\n---\n\n`;
    markdown += `*Generated on ${new Date().toLocaleString()}*\n`;

    // Download as file
    const blob = new Blob([markdown], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${round.name.replace(/\s+/g, '-').toLowerCase()}-synthesis.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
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

          <div className="flex gap-2">
            {synthesisData && (
              <button
                onClick={handleExportSynthesis}
                className="flex items-center gap-2 px-4 py-2 bg-zinc-700 hover:bg-zinc-600 text-sm text-white transition-colors"
              >
                <Download className="w-4 h-4" />
                export summary
              </button>
            )}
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
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs text-zinc-500">
              {round.sessions?.length || 0} sessions in this round
            </p>
            <button
              onClick={() => setShowAddSessionModal(true)}
              className="flex items-center gap-1 px-3 py-1 bg-blue-600 hover:bg-blue-700 text-xs text-white transition-colors"
            >
              <Plus className="w-3 h-3" />
              add session
            </button>
          </div>

          {round.sessions && round.sessions.length > 0 ? (
            <div className="space-y-2">
              {round.sessions.map((session: any) => (
                <div
                  key={session.id}
                  className="bg-[#0a0a0a] border border-zinc-700 p-4 hover:border-zinc-600 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <Link
                      to={`/projects/${projectId}/sessions/${session.id}`}
                      className="flex-1"
                    >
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
                    </Link>

                    <button
                      onClick={() => handleUnlinkSession(session.id)}
                      className="p-1 text-red-400 hover:text-red-300 transition-colors"
                      title="Remove from round"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-[#0a0a0a] border border-zinc-700 p-8 text-center">
              <p className="text-sm text-zinc-400 mb-2">no sessions in this round yet</p>
              <p className="text-xs text-zinc-600 mb-4">
                add sessions to this round to analyze them together
              </p>
              <button
                onClick={() => setShowAddSessionModal(true)}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-sm text-white transition-colors"
              >
                add first session
              </button>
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

      {/* Add Session Modal */}
      {showAddSessionModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="bg-[#0a0a0a] border border-zinc-700 max-w-2xl w-full mx-4 max-h-[80vh] flex flex-col">
            <div className="border-b border-zinc-700 px-5 py-3 flex items-center justify-between">
              <h2 className="text-sm font-medium text-zinc-300">add session to round</h2>
              <button
                onClick={() => setShowAddSessionModal(false)}
                className="text-zinc-500 hover:text-zinc-400 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              {sessions
                .filter((s) => !round.sessions?.some((rs: any) => rs.id === s.id))
                .map((session) => (
                  <button
                    key={session.id}
                    onClick={() => handleLinkSession(session.id)}
                    disabled={linkingSession === session.id}
                    className="w-full text-left p-3 border border-zinc-700 hover:border-zinc-600 disabled:opacity-50 disabled:cursor-not-allowed mb-2 transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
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
                      {linkingSession === session.id && (
                        <Loader2 className="w-4 h-4 animate-spin text-blue-400" />
                      )}
                    </div>
                  </button>
                ))}

              {sessions.filter((s) => !round.sessions?.some((rs: any) => rs.id === s.id))
                .length === 0 && (
                <div className="text-center py-8">
                  <p className="text-sm text-zinc-400">all sessions are already in this round</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
