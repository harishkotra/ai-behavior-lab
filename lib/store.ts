import { create } from "zustand";
import type { BehaviorResponse, Provider } from "@/lib/types";

type ToggleState = {
  memoryOn: boolean;
  contextOn: boolean;
  harnessOn: boolean;
};

type AppState = {
  input: string;
  provider: Provider;
  toggles: ToggleState;
  compareRuns: BehaviorResponse[];
  singleRun: BehaviorResponse | null;
  loadingCompare: boolean;
  loadingSingle: boolean;
  setInput: (input: string) => void;
  setProvider: (provider: Provider) => void;
  setToggle: (key: keyof ToggleState, value: boolean) => void;
  setCompareRuns: (runs: BehaviorResponse[]) => void;
  setSingleRun: (run: BehaviorResponse | null) => void;
  setLoadingCompare: (loading: boolean) => void;
  setLoadingSingle: (loading: boolean) => void;
};

export const useLabStore = create<AppState>((set) => ({
  input: "Suggest dinner",
  provider: "openai",
  toggles: {
    memoryOn: true,
    contextOn: true,
    harnessOn: true
  },
  compareRuns: [],
  singleRun: null,
  loadingCompare: false,
  loadingSingle: false,
  setInput: (input) => set({ input }),
  setProvider: (provider) => set({ provider }),
  setToggle: (key, value) =>
    set((state) => ({
      toggles: {
        ...state.toggles,
        [key]: value
      }
    })),
  setCompareRuns: (compareRuns) => set({ compareRuns }),
  setSingleRun: (singleRun) => set({ singleRun }),
  setLoadingCompare: (loadingCompare) => set({ loadingCompare }),
  setLoadingSingle: (loadingSingle) => set({ loadingSingle })
}));
