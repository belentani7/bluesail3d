import type { AdaptiveQualityConfig } from './adaptiveQuality';

export type ShaderSource = {
  vertex: string;
  fragment: string;
};

export interface ShaderProgram {
  program: WebGLProgram;
  vertexShader: WebGLShader;
  fragmentShader: WebGLShader;
  locations: Map<string, WebGLUniformLocation | number>;
}

interface ShaderRegistryOptions {
  quality: AdaptiveQualityConfig;
}

export class ShaderRegistry {
  private gl: WebGL2RenderingContext;
  private shaders = new Map<string, ShaderSource>();
  private programs = new Map<string, ShaderProgram>();
  private quality: AdaptiveQualityConfig;

  constructor(gl: WebGL2RenderingContext, options: ShaderRegistryOptions) {
    this.gl = gl;
    this.quality = options.quality;
  }

  /**
   * Registers a GLSL shader pair by name without compiling immediately.
   * Shader sources can be switched at runtime by re-registering.
   */
  register(name: string, source: ShaderSource): void {
    this.shaders.set(name, source);
    // Invalidate cached program so next getProgram() recompiles
    this.programs.delete(name);
  }

  /**
   * Compiles (or retrieves cached) a WebGL program for the given name.
   * Returns null if the shader isn't registered or compilation fails.
   */
  getProgram(name: string): ShaderProgram | null {
    const cached = this.programs.get(name);
    if (cached) return cached;

    const source = this.shaders.get(name);
    if (!source) return null;

    const program = this.compileProgram(source.vertex, source.fragment);
    if (!program) return null;

    this.programs.set(name, program);
    return program;
  }

  /**
   * Removes a shader and its compiled program from the registry.
   */
  unregister(name: string): void {
    const program = this.programs.get(name);
    if (program) {
      this.gl.deleteProgram(program.program);
      this.gl.deleteShader(program.vertexShader);
      this.gl.deleteShader(program.fragmentShader);
      this.programs.delete(name);
    }
    this.shaders.delete(name);
  }

  /**
   * Releases all compiled programs and shaders. Call before context loss.
   */
  destroy(): void {
    for (const program of this.programs.values()) {
      this.gl.deleteProgram(program.program);
      this.gl.deleteShader(program.vertexShader);
      this.gl.deleteShader(program.fragmentShader);
    }
    this.programs.clear();
    this.shaders.clear();
  }

  private compileShader(source: string, type: number): WebGLShader | null {
    const shader = this.gl.createShader(type);
    if (!shader) return null;

    this.gl.shaderSource(shader, source);
    this.gl.compileShader(shader);

    if (!this.gl.getShaderParameter(shader, this.gl.COMPILE_STATUS)) {
      const info = this.gl.getShaderInfoLog(shader);
      this.gl.deleteShader(shader);
      console.error(`Shader compilation failed (${type === this.gl.VERTEX_SHADER ? 'vertex' : 'fragment'}):`, info);
      return null;
    }

    return shader;
  }

  private compileProgram(vertexSource: string, fragmentSource: string): ShaderProgram | null {
    const vertexShader = this.compileShader(vertexSource, this.gl.VERTEX_SHADER);
    const fragmentShader = this.compileShader(fragmentSource, this.gl.FRAGMENT_SHADER);
    if (!vertexShader || !fragmentShader) return null;

    const program = this.gl.createProgram();
    if (!program) return null;

    this.gl.attachShader(program, vertexShader);
    this.gl.attachShader(program, fragmentShader);
    this.gl.linkProgram(program);

    if (!this.gl.getProgramParameter(program, this.gl.LINK_STATUS)) {
      const info = this.gl.getProgramInfoLog(program);
      this.gl.deleteProgram(program);
      this.gl.deleteShader(vertexShader);
      this.gl.deleteShader(fragmentShader);
      console.error(`Program link failed:`, info);
      return null;
    }

    // Cache uniform/attribute locations
    const locations = new Map<string, WebGLUniformLocation | number>();
    const uniformCount = this.gl.getProgramParameter(program, this.gl.ACTIVE_UNIFORMS) as number;
    for (let i = 0; i < uniformCount; i++) {
      const info = this.gl.getActiveUniform(program, i);
      if (info) {
        const loc = this.gl.getUniformLocation(program, info.name);
        if (loc) locations.set(info.name, loc);
      }
    }
    const attribCount = this.gl.getProgramParameter(program, this.gl.ACTIVE_ATTRIBUTES) as number;
    for (let i = 0; i < attribCount; i++) {
      const info = this.gl.getActiveAttrib(program, i);
      if (info) {
        const loc = this.gl.getAttribLocation(program, info.name);
        if (loc >= 0) locations.set(info.name, loc);
      }
    }

    return { program, vertexShader, fragmentShader, locations };
  }

  getQuality(): AdaptiveQualityConfig {
    return this.quality;
  }
}

