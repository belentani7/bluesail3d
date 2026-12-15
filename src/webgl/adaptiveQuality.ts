export type QualityTier = 'low' | 'medium' | 'high';

export interface AdaptiveQualityConfig {
  tier: QualityTier;
  maxParticles: number;
  maxTextureSize: number;
  antialias: boolean;
  preserveDrawingBuffer: boolean;
  powerPreference: 'default' | 'low-power' | 'high-performance';
  pixelRatio: number;
  enablePostProcessing: boolean;
  enableShadows: boolean;
}

const LOW_QUALITY: AdaptiveQualityConfig = {
  tier: 'low',
  maxParticles: 2000,
  maxTextureSize: 1024,
  antialias: false,
  preserveDrawingBuffer: false,
  powerPreference: 'low-power',
  pixelRatio: 1,
  enablePostProcessing: false,
  enableShadows: false,
};

const MEDIUM_QUALITY: AdaptiveQualityConfig = {
  tier: 'medium',
  maxParticles: 8000,
  maxTextureSize: 2048,
  antialias: true,
  preserveDrawingBuffer: false,
  powerPreference: 'default',
  pixelRatio: 1.5,
  enablePostProcessing: true,
  enableShadows: false,
};

const HIGH_QUALITY: AdaptiveQualityConfig = {
  tier: 'high',
  maxParticles: 30000,
  maxTextureSize: 4096,
  antialias: true,
  preserveDrawingBuffer: true,
  powerPreference: 'high-performance',
  pixelRatio: 2,
  enablePostProcessing: true,
  enableShadows: true,
};

/**
 * Detects the appropriate WebGL quality tier for the client hardware.
 * Intel UHD 620 baseline targets 'low' or 'medium' to stay within 60fps
 * on integrated graphics without a dedicated GPU.
 */
export function detectAdaptiveQuality(): AdaptiveQualityConfig {
  const canvas = document.createElement('canvas');
  let gl: WebGLRenderingContext | null = null;

  try {
    gl =
      canvas.getContext('webgl2', { powerPreference: 'low-power' }) ||
      canvas.getContext('webgl', { powerPreference: 'low-power' });
  } catch {
    // fall through to low quality
  }

  if (!gl) {
    return LOW_QUALITY;
  }

  const renderer = gl.getParameter(gl.RENDERER) as string;
  const vendor = gl.getParameter(gl.VENDOR) as string;
  const maxTextureSize = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number;
  const maxVertexAttribs = gl.getParameter(gl.MAX_VERTEX_ATTRIBS) as number;
  const maxSamples = gl.getParameter((gl as WebGL2RenderingContext).MAX_SAMPLES) as number;

  const isIntegrated =
    /intel|amd|apple|qualcomm|mediatek|arm/i.test(renderer + vendor) &&
    !/nvidia|geforce|rtx|gtx/i.test(renderer + vendor);

  const isLowEnd =
    isIntegrated ||
    maxTextureSize <= 2048 ||
    maxVertexAttribs <= 8 ||
    maxSamples <= 0;

  gl.getExtension('WEBGL_lose_context')?.loseContext();

  if (isLowEnd || maxTextureSize <= 1024) {
    return LOW_QUALITY;
  }

  if (maxTextureSize <= 2048 && maxVertexAttribs <= 16) {
    return MEDIUM_QUALITY;
  }

  return HIGH_QUALITY;
}

export default detectAdaptiveQuality;

