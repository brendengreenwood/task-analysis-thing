import { create } from 'zustand';
import { api } from '../lib/api';

export type RoundStatus = 'active' | 'synthesizing' | 'complete';

export interface ResearchRound {
  id: string;
  projectId: string;
  name: string;
  description: string | null;
  targetPersonaId: string | null;
  status: RoundStatus;
  createdAt: Date;
  completedAt: Date | null;
  sessions?: any[]; // Populated when fetching single round
  extractionCount?: number; // Populated when fetching single round
}

interface ResearchRoundStore {
  rounds: ResearchRound[];
  loading: boolean;

  fetchRounds: (projectId: string) => Promise<void>;
  fetchRound: (roundId: string) => Promise<ResearchRound>;
  createRound: (projectId: string, data: {
    name: string;
    description?: string;
    targetPersonaId?: string;
    status?: RoundStatus;
  }) => Promise<ResearchRound>;
  updateRound: (roundId: string, data: Partial<{
    name: string;
    description: string;
    targetPersonaId: string;
    status: RoundStatus;
  }>) => Promise<void>;
  deleteRound: (roundId: string) => Promise<void>;
  linkSession: (roundId: string, sessionId: string) => Promise<void>;
  unlinkSession: (roundId: string, sessionId: string) => Promise<void>;
}

export const useResearchRoundStore = create<ResearchRoundStore>((set, get) => ({
  rounds: [],
  loading: false,

  fetchRounds: async (projectId: string) => {
    set({ loading: true });
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:4111'}/api/projects/${projectId}/research-rounds`);
      if (!response.ok) throw new Error('Failed to fetch research rounds');

      const rounds = await response.json();
      const transformedRounds = rounds.map((r: any) => ({
        ...r,
        createdAt: new Date(r.createdAt),
        completedAt: r.completedAt ? new Date(r.completedAt) : null,
      }));

      set({ rounds: transformedRounds, loading: false });
    } catch (error) {
      console.error('Failed to fetch research rounds:', error);
      set({ loading: false });
    }
  },

  fetchRound: async (roundId: string) => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:4111'}/api/research-rounds/${roundId}`);
      if (!response.ok) throw new Error('Failed to fetch research round');

      const round = await response.json();
      return {
        ...round,
        createdAt: new Date(round.createdAt),
        completedAt: round.completedAt ? new Date(round.completedAt) : null,
      };
    } catch (error) {
      console.error('Failed to fetch research round:', error);
      throw error;
    }
  },

  createRound: async (projectId: string, data) => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:4111'}/api/projects/${projectId}/research-rounds`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      if (!response.ok) throw new Error('Failed to create research round');

      const round = await response.json();
      const transformedRound = {
        ...round,
        createdAt: new Date(round.createdAt),
        completedAt: round.completedAt ? new Date(round.completedAt) : null,
      };

      set((state) => ({
        rounds: [...state.rounds, transformedRound],
      }));

      return transformedRound;
    } catch (error) {
      console.error('Failed to create research round:', error);
      throw error;
    }
  },

  updateRound: async (roundId: string, data) => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:4111'}/api/research-rounds/${roundId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      if (!response.ok) throw new Error('Failed to update research round');

      const updated = await response.json();
      set((state) => ({
        rounds: state.rounds.map(r =>
          r.id === roundId ? {
            ...r,
            ...updated,
            createdAt: new Date(updated.createdAt),
            completedAt: updated.completedAt ? new Date(updated.completedAt) : null,
          } : r
        ),
      }));
    } catch (error) {
      console.error('Failed to update research round:', error);
      throw error;
    }
  },

  deleteRound: async (roundId: string) => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:4111'}/api/research-rounds/${roundId}`, {
        method: 'DELETE',
      });

      if (!response.ok) throw new Error('Failed to delete research round');

      set((state) => ({
        rounds: state.rounds.filter(r => r.id !== roundId),
      }));
    } catch (error) {
      console.error('Failed to delete research round:', error);
      throw error;
    }
  },

  linkSession: async (roundId: string, sessionId: string) => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:4111'}/api/research-rounds/${roundId}/sessions/${sessionId}`, {
        method: 'POST',
      });

      if (!response.ok) throw new Error('Failed to link session to round');
    } catch (error) {
      console.error('Failed to link session to round:', error);
      throw error;
    }
  },

  unlinkSession: async (roundId: string, sessionId: string) => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:4111'}/api/research-rounds/${roundId}/sessions/${sessionId}`, {
        method: 'DELETE',
      });

      if (!response.ok) throw new Error('Failed to unlink session from round');
    } catch (error) {
      console.error('Failed to unlink session from round:', error);
      throw error;
    }
  },
}));
