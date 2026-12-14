// Modulos de three que @types/three 0.187 no declara.

declare module 'three/addons/shaders/ChromaticAberrationShader.js' {
  export const ChromaticAberrationShader: {
    uniforms: Record<string, { value: unknown }>;
    vertexShader: string;
    fragmentShader: string;
  };
}
