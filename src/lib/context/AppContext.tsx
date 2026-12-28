'use client';
import React, { createContext, useContext, useReducer, ReactNode } from 'react';

// Error boundary state
type AppState = {
  hasError: boolean;
  errorMessage: string | null;
};

type Action = { type: 'SET_ERROR'; payload: string } | { type: 'CLEAR_ERROR' };

const AppStateContext = createContext<{ state: AppState; dispatch: React.Dispatch<Action> } | undefined>(undefined);

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'SET_ERROR': return { hasError: true, errorMessage: action.payload };
    case 'CLEAR_ERROR': return { hasError: false, errorMessage: null };
    default: return state;
  }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, { hasError: false, errorMessage: null });
  return <AppStateContext.Provider value={{ state, dispatch }}>{children}</AppStateContext.Provider>;
}

export function useAppError() {
  const context = useContext(AppStateContext);
  if (!context) throw new Error('useAppError must be used within AppProvider');
  return context;
}
