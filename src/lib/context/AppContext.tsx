'use client';

import React, {
  createContext,
  useContext,
  useReducer,
  useCallback,
  useMemo,
  useRef,
  useEffect,
  ReactNode,
} from 'react';
import { FactorWeights, DEFAULT_WEIGHTS } from '@/lib/trading/scoring';
import { RiskConfig, DEFAULT_RISK_CONFIG } from '@/lib/trading/risk';
import { getUniverse } from '@/lib/market/universe';
import {
  DEFAULT_THEME,
  isThemeName,
  THEME_STORAGE_KEY,
  ThemeName,
} from '@/lib/theme';

const STORAGE_KEY = 'tradesignal:preferences:v1';
const DEFAULT_WATCHLIST = getUniverse()
  .filter((u) => u.sector !== 'Index')
  .slice(0, 8)
  .map((u) => u.symbol);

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
  /** User-managed watchlist of symbols (persisted to localStorage). */
  watchlist: string[];
  /** Active visual theme. */
  theme: ThemeName;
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
  | { type: 'SET_COMMAND_PALETTE'; payload: boolean }
  | { type: 'ADD_TO_WATCHLIST'; payload: string }
  | { type: 'REMOVE_FROM_WATCHLIST'; payload: string }
  | { type: 'SET_THEME'; payload: ThemeName }
  | { type: 'HYDRATE'; payload: Partial<AppState> };

const initialState: AppState = {
  hasError: false,
  errorMessage: null,
  selectedSymbol: 'RELIANCE',
  weights: { ...DEFAULT_WEIGHTS },
  riskConfig: { ...DEFAULT_RISK_CONFIG },
  toasts: [],
  commandPaletteOpen: false,
  watchlist: DEFAULT_WATCHLIST,
  theme: DEFAULT_THEME,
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
    case 'ADD_TO_WATCHLIST':
      return state.watchlist.includes(action.payload)
        ? state
        : { ...state, watchlist: [...state.watchlist, action.payload] };
    case 'REMOVE_FROM_WATCHLIST':
      return { ...state, watchlist: state.watchlist.filter((s) => s !== action.payload) };
    case 'SET_THEME':
      return { ...state, theme: action.payload };
    case 'HYDRATE':
      return { ...state, ...action.payload };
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
  addToWatchlist: (symbol: string) => void;
  removeFromWatchlist: (symbol: string) => void;
  setTheme: (theme: ThemeName) => void;
  toast: (message: string, tone?: ToastTone) => void;
  dismissToast: (id: number) => void;
  openCommandPalette: () => void;
  closeCommandPalette: () => void;
}

const AppStateContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const toastId = useRef(1);
  const hydrated = useRef(false);

  // Apply the current theme to <html> and persist it.
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', state.theme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, state.theme);
    } catch {
      // storage unavailable
    }
  }, [state.theme]);

  // Load persisted preferences once on mount (client only).
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<AppState>;
        const patch: Partial<AppState> = {};
        if (typeof parsed.selectedSymbol === 'string' && parsed.selectedSymbol) {
          patch.selectedSymbol = parsed.selectedSymbol.toUpperCase();
        }
        // An explicit `?symbol=` in the address bar always wins over the
        // persisted preference, so shared links open the intended instrument.
        const urlSymbol = new URLSearchParams(window.location.search)
          .get('symbol')
          ?.trim()
          .toUpperCase();
        if (urlSymbol) patch.selectedSymbol = urlSymbol;
        if (parsed.weights) patch.weights = { ...DEFAULT_WEIGHTS, ...parsed.weights };
        if (parsed.riskConfig) patch.riskConfig = { ...DEFAULT_RISK_CONFIG, ...parsed.riskConfig };
        if (Array.isArray(parsed.watchlist) && parsed.watchlist.length > 0) {
          patch.watchlist = parsed.watchlist;
        }
        if (isThemeName(parsed.theme)) patch.theme = parsed.theme;
        dispatch({ type: 'HYDRATE', payload: patch });
      }
    } catch {
      // Ignore corrupt preferences and keep defaults.
    } finally {
      hydrated.current = true;
    }
  }, []);

  // Persist relevant preferences on every change (after hydration).
  useEffect(() => {
    if (!hydrated.current) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          selectedSymbol: state.selectedSymbol,
          weights: state.weights,
          riskConfig: state.riskConfig,
          watchlist: state.watchlist,
        })
      );
    } catch {
      // Storage may be unavailable (private mode); ignore.
    }
  }, [state.selectedSymbol, state.weights, state.riskConfig, state.watchlist]);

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

  /** Update the active symbol and mirror it to the `?symbol=` query param. */
  const setSymbol = useCallback((symbol: string) => {
    const next = symbol.toUpperCase();
    dispatch({ type: 'SET_SYMBOL', payload: next });
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('symbol')?.toUpperCase() === next) return;
      params.set('symbol', next);
      window.history.replaceState(
        null,
        '',
        `${window.location.pathname}?${params.toString()}`
      );
    } catch {
      // History API unavailable — ignore.
    }
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      state,
      dispatch,
      setSymbol,
      setWeights: (weights) => dispatch({ type: 'SET_WEIGHTS', payload: weights }),
      resetWeights: () => dispatch({ type: 'RESET_WEIGHTS' }),
      setRiskConfig: (config) => dispatch({ type: 'SET_RISK_CONFIG', payload: config }),
      resetRiskConfig: () => dispatch({ type: 'RESET_RISK_CONFIG' }),
      addToWatchlist: (symbol) =>
        dispatch({ type: 'ADD_TO_WATCHLIST', payload: symbol.toUpperCase() }),
      removeFromWatchlist: (symbol) =>
        dispatch({ type: 'REMOVE_FROM_WATCHLIST', payload: symbol.toUpperCase() }),
      setTheme: (theme) => dispatch({ type: 'SET_THEME', payload: theme }),
      toast,
      dismissToast,
      openCommandPalette: () => dispatch({ type: 'SET_COMMAND_PALETTE', payload: true }),
      closeCommandPalette: () => dispatch({ type: 'SET_COMMAND_PALETTE', payload: false }),
    }),
    [state, setSymbol, toast, dismissToast]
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
