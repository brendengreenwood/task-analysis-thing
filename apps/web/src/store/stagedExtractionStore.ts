import { create } from 'zustand';

export type ExtractionType = 'insight' | 'workflow' | 'persona_update' | 'belief' | 'vocabulary';
export type ExtractionStatus = 'pending' | 'accepted' | 'rejected' | 'merged';

export interface StagedExtraction {
  id: string;
  sessionId: string;
  roundId: string | null;
  projectId: string;
  type: ExtractionType;
  data: {
    // For insights:
    content?: string;
    insightType?: 'observation' | 'pattern' | 'quote' | 'pain_point';
    severity?: 'low' | 'medium' | 'high' | 'critical';

    // For workflows:
    activityName?: string;
    tasks?: { name: string; operations: string[] }[];

    // For persona updates:
    field?: 'goals' | 'frustrations' | 'tools' | 'skills' | 'description';
    value?: string;
    personaId?: string;

    // For beliefs:
    belief?: string;
    reality?: string;
    isMismatch?: boolean;

    // For vocabulary:
    userTerm?: string;
    systemTerm?: string;
  };
  sourceText: string | null;
  timestamp: string | null;
  status: ExtractionStatus;
  promotedEntityId: string | null;
  createdAt: Date;
}

interface StagedExtractionStore {
  extractions: StagedExtraction[];
  loading: boolean;

  fetchExtractionsBySession: (sessionId: string) => Promise<void>;
  fetchExtractionsByRound: (roundId: string) => Promise<void>;
  createExtraction: (sessionId: string, data: {
    roundId?: string;
    type: ExtractionType;
    data: StagedExtraction['data'];
    sourceText?: string;
    timestamp?: string;
  }) => Promise<StagedExtraction>;
  updateExtraction: (extractionId: string, data: Partial<{
    type: ExtractionType;
    data: StagedExtraction['data'];
    sourceText: string;
    timestamp: string;
    status: ExtractionStatus;
  }>) => Promise<void>;
  deleteExtraction: (extractionId: string) => Promise<void>;
  promoteExtraction: (extractionId: string) => Promise<{ success: boolean; promotedEntityId?: string }>;
}

export const useStagedExtractionStore = create<StagedExtractionStore>((set, get) => ({
  extractions: [],
  loading: false,

  fetchExtractionsBySession: async (sessionId: string) => {
    set({ loading: true });
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:4111'}/api/sessions/${sessionId}/staged-extractions`);
      if (!response.ok) throw new Error('Failed to fetch staged extractions');

      const extractions = await response.json();
      const transformedExtractions = extractions.map((e: any) => ({
        ...e,
        createdAt: new Date(e.createdAt),
      }));

      set({ extractions: transformedExtractions, loading: false });
    } catch (error) {
      console.error('Failed to fetch staged extractions:', error);
      set({ loading: false });
    }
  },

  fetchExtractionsByRound: async (roundId: string) => {
    set({ loading: true });
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:4111'}/api/research-rounds/${roundId}/staged-extractions`);
      if (!response.ok) throw new Error('Failed to fetch staged extractions');

      const extractions = await response.json();
      const transformedExtractions = extractions.map((e: any) => ({
        ...e,
        createdAt: new Date(e.createdAt),
      }));

      set({ extractions: transformedExtractions, loading: false });
    } catch (error) {
      console.error('Failed to fetch staged extractions:', error);
      set({ loading: false });
    }
  },

  createExtraction: async (sessionId: string, data) => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:4111'}/api/sessions/${sessionId}/staged-extractions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      if (!response.ok) throw new Error('Failed to create staged extraction');

      const extraction = await response.json();
      const transformedExtraction = {
        ...extraction,
        createdAt: new Date(extraction.createdAt),
      };

      set((state) => ({
        extractions: [...state.extractions, transformedExtraction],
      }));

      return transformedExtraction;
    } catch (error) {
      console.error('Failed to create staged extraction:', error);
      throw error;
    }
  },

  updateExtraction: async (extractionId: string, data) => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:4111'}/api/staged-extractions/${extractionId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      if (!response.ok) throw new Error('Failed to update staged extraction');

      const updated = await response.json();
      set((state) => ({
        extractions: state.extractions.map(e =>
          e.id === extractionId ? {
            ...e,
            ...updated,
            createdAt: new Date(updated.createdAt),
          } : e
        ),
      }));
    } catch (error) {
      console.error('Failed to update staged extraction:', error);
      throw error;
    }
  },

  deleteExtraction: async (extractionId: string) => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:4111'}/api/staged-extractions/${extractionId}`, {
        method: 'DELETE',
      });

      if (!response.ok) throw new Error('Failed to delete staged extraction');

      set((state) => ({
        extractions: state.extractions.filter(e => e.id !== extractionId),
      }));
    } catch (error) {
      console.error('Failed to delete staged extraction:', error);
      throw error;
    }
  },

  promoteExtraction: async (extractionId: string) => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:4111'}/api/staged-extractions/${extractionId}/promote`, {
        method: 'POST',
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to promote staged extraction');
      }

      const result = await response.json();

      // Update the extraction status in local state
      set((state) => ({
        extractions: state.extractions.map(e =>
          e.id === extractionId ? {
            ...e,
            status: 'accepted' as ExtractionStatus,
            promotedEntityId: result.promotedEntityId,
          } : e
        ),
      }));

      return {
        success: result.success,
        promotedEntityId: result.promotedEntityId,
      };
    } catch (error) {
      console.error('Failed to promote staged extraction:', error);
      throw error;
    }
  },
}));
