declare module 'animejs' {
  export function animate(targets: any, params?: Record<string, any>): any;
  export function createTimeline(params?: Record<string, any>): any;
  export namespace utils {
    export function stagger(val: any, params?: any): any;
    export function random(min: number, max: number): number;
  }
}
