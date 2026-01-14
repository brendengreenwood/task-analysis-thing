import React, { createContext, useContext, useState, ReactNode } from 'react';

interface ChatContextValue {
  sessionMode?: 'notes' | 'transcript';
  sessionTranscript?: string;
  personaActiveTab?: string;
  setSessionMode: (mode: 'notes' | 'transcript' | undefined) => void;
  setSessionTranscript: (transcript: string | undefined) => void;
  setPersonaActiveTab: (tab: string | undefined) => void;
}

const ChatContext = createContext<ChatContextValue | undefined>(undefined);

export function ChatContextProvider({ children }: { children: ReactNode }) {
  const [sessionMode, setSessionMode] = useState<'notes' | 'transcript' | undefined>();
  const [sessionTranscript, setSessionTranscript] = useState<string | undefined>();
  const [personaActiveTab, setPersonaActiveTab] = useState<string | undefined>();

  const wrappedSetSessionMode = (mode: 'notes' | 'transcript' | undefined) => {
    console.log('[ChatContext] setSessionMode:', mode);
    setSessionMode(mode);
  };

  const wrappedSetSessionTranscript = (transcript: string | undefined) => {
    console.log('[ChatContext] setSessionTranscript:', {
      hasTranscript: !!transcript,
      length: transcript?.length,
    });
    setSessionTranscript(transcript);
  };

  const wrappedSetPersonaActiveTab = (tab: string | undefined) => {
    console.log('[ChatContext] setPersonaActiveTab:', tab);
    setPersonaActiveTab(tab);
  };

  return (
    <ChatContext.Provider
      value={{
        sessionMode,
        sessionTranscript,
        personaActiveTab,
        setSessionMode: wrappedSetSessionMode,
        setSessionTranscript: wrappedSetSessionTranscript,
        setPersonaActiveTab: wrappedSetPersonaActiveTab,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
}

export function useChatContext() {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error('useChatContext must be used within ChatContextProvider');
  }
  return context;
}
