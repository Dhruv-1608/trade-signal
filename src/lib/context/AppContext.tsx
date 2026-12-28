'use client';

import React, {
  createContext,
  useContext,
  useReducer,
  useCallback,
  useMemo,
  useRef,
  ReactNode,
} from 'react';
import { FactorWeights, DEFAULT_WEIGHTS } from '@/lib/trading/scoring';
import { RiskConfig, DEFAULT_RISK_CONFIG } from '@/lib/trading/risk';

/* -------------------------------------------------------------------------- */
/*  Toasts                                                                    */
/* -------------------------------------------------------------------------- */

export type ToastTone = 'info' | 'success' | 'error';

export interface Toast {
  id: number;
  message: string;
  tone: ToastTone;
}

/* -------------------------------------------------------------------------- */
/*  State                                                                     */
/* -------------------------------------------------------------------------- */

type AppState = {
  hasError: boolean;
  errorMessage: string | null;
  selectedSymbol: string;
  weights: FactorWeights;
  riskConfig: RiskConfig;
  toasts: Toast[];
  /** Global command palette visibility. */
  commandPaletteOpen: boolean;
};

type Action =
  | { type: 'SET_ERROR'; payload: string }
  | { type: 'CLEAR_ERROR' }
  | { type: 'SET_SYMBOL'; payload: string }
  | { type: 'SET_WEIGHTS'; payload: Partial<FactorWeights> }
  | { type: 'RESET_WEIGHTS' }
  | { type: 'SET_RISK_CONFIG'; payload: Partial<RiskConfig> }
  | { type: 'RESET_RISK_CONFIG' }
  | { type: 'PUSH_TOAST'; payload: Toast }
  | { type: 'DISMISS_TOAST'; payload: number }
  | { type: 'SET_COMMAND_PALETTE'; payload: boolean };

const initialState: AppState = {
  hasError: false,
  errorMessage: null,
  selectedSymbol: 'RELIANCE',
  weights: { ...DEFAULT_WEIGHTS },
  riskConfig: { ...DEFAULT_RISK_CONFIG },
  toasts: [],
  commandPaletteOpen: false,
};

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'SET_ERROR':
      return { ...state, hasError: true, errorMessage: action.payload };
    case 'CLEAR_ERROR':
      return { ...state, hasError: false, errorMessage: null };
    case 'SET_SYMBOL':
      return { ...state, selectedSymbol: action.payload };
    case 'SET_WEIGHTS':
      return { ...state, weights: { ...state.weights, ...action.payload } };
    case 'RESET_WEIGHTS':
      return { ...state, weights: { ...DEFAULT_WEIGHTS } };
    case 'SET_RISK_CONFIG':
      return { ...state, riskConfig: { ...state.riskConfig, ...action.payload } };
    case 'RESET_RISK_CONFIG':
      return { ...state, riskConfig: { ...DEFAULT_RISK_CONFIG } };
    case 'PUSH_TOAST':
      return { ...state, toasts: [...state.toasts, action.payload].slice(-4) };
    case 'DISMISS_TOAST':
      return { ...state, toasts: state.toasts.filter((t) => t.id !== action.payload) };
    case 'SET_COMMAND_PALETTE':
      return { ...state, commandPaletteOpen: action.payload };
    default:
      return state;
  }
}

interface AppContextValue {
  state: AppState;
  dispatch: React.Dispatch<Action>;
  setSymbol: (symbol: string) => void;
  setWeights: (weights: Partial<FactorWeights>) => void;
  resetWeights: () => void;
  setRiskConfig: (config: Partial<RiskConfig>) => void;
  resetRiskConfig: () => void;
  toast: (message: string, tone?: ToastTone) => void;
  dismissToast: (id: number) => void;
  openCommandPalette: () => void;
  closeCommandPalette: () => void;
}

const AppStateContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const toastId = useRef(1);

  const dismissToast = useCallback((id: number) => {
    dispatch({ type: 'DISMISS_TOAST', payload: id });
  }, []);

  const toast = useCallback(
    (message: string, tone: ToastTone = 'info') => {
      const id = toastId.current++;
      dispatch({ type: 'PUSH_TOAST', payload: { id, message, tone } });
      setTimeout(() => dispatch({ type: 'DISMISS_TOAST', payload: id }), 4200);
    },
    []
  );

  const value = useMemo<AppContextValue>(
    () => ({
      state,
      dispatch,
      setSymbol: (symbol) => dispatch({ type: 'SET_SYMBOL', payload: symbol.toUpperCase() }),
      setWeights: (weights) => dispatch({ type: 'SET_WEIGHTS', payload: weights }),
      resetWeights: () => dispatch({ type: 'RESET_WEIGHTS' }),
      setRiskConfig: (config) => dispatch({ type: 'SET_RISK_CONFIG', payload: config }),
      resetRiskConfig: () => dispatch({ type: 'RESET_RISK_CONFIG' }),
      toast,
      dismissToast,
      openCommandPalette: () => dispatch({ type: 'SET_COMMAND_PALETTE', payload: true }),
      closeCommandPalette: () => dispatch({ type: 'SET_COMMAND_PALETTE', payload: false }),
    }),
    [state, toast, dismissToast]
  );

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useApp(): AppContextValue {
  const context = useContext(AppStateContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
}

/** Backwards-compatible alias used by the error boundary. */
export function useAppError() {
  const { state, dispatch } = useApp();
  return { state, dispatch };
}
