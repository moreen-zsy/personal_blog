declare module "powerglitch" {
  interface GlitchOptions {
    playMode?: "always" | "hover" | "click" | "manual";
    createContainers?: boolean;
    hideOverflow?: boolean;
    timing?: {
      duration?: number;
      iterations?: number | typeof Infinity;
      easing?: string;
    };
    glitchTimeSpan?: { start?: number; end?: number };
    shake?: { velocity?: number; amplitudeX?: number; amplitudeY?: number };
    slice?: {
      count?: number;
      velocity?: number;
      minHeight?: number;
      maxHeight?: number;
      hueRotate?: boolean;
    };
  }
  interface GlitchResult {
    containers: HTMLElement[];
    startGlitch: () => void;
    stopGlitch: () => void;
  }
  export const PowerGlitch: {
    glitch: (element: HTMLElement, options?: GlitchOptions) => GlitchResult;
  };
}
