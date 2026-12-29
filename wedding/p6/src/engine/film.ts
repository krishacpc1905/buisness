import { HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Matrix4, PerspectiveCamera, ShaderMaterial, Vector2, Vector3, Vector4, WebGLRenderTarget, type Scene, type WebGLRenderer } from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const vertexShader = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const LEVELS = 5;

/** Draws the scene in full light range, lets bright parts glow, then grades it like film. */
export function createFilm(renderer: WebGLRenderer, reduced: boolean) {
  let frame = new WebGLRenderTarget(4, 4, { type: HalfFloatType, samples: 4 });
  const glows = Array.from({ length: LEVELS }, () => new WebGLRenderTarget(4, 4, { type: HalfFloatType, depthBuffer: false }));
  const down = new FullScreenQuad(new ShaderMaterial({
    vertexShader, depthTest: false, depthWrite: false, uniforms: { uFrom: { value: null }, uTexel: { value: new Vector2() }, uFirst: { value: 0 } },
    fragmentShader: `varying vec2 vUv; uniform sampler2D uFrom; uniform vec2 uTexel; uniform float uFirst;
      vec3 at(float x, float y) { vec3 c = min(texture2D(uFrom, vUv + uTexel * vec2(x, y)).rgb, vec3(24.0)); if (uFirst > 0.5) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(0.75, 2.2, l); c /= 1.0 + l * 0.06; } return c; }
      void main() { gl_FragColor = vec4(at(0.0, 0.0) * 0.25 + (at(-1.0, -1.0) + at(1.0, -1.0) + at(-1.0, 1.0) + at(1.0, 1.0)) * 0.125 + (at(-2.0, 0.0) + at(2.0, 0.0) + at(0.0, -2.0) + at(0.0, 2.0)) * 0.0625, 1.0); }`,
  }));
  const up = new FullScreenQuad(new ShaderMaterial({
    vertexShader, depthTest: false, depthWrite: false, transparent: true, blending: 2, uniforms: { uFrom: { value: null }, uTexel: { value: new Vector2() }, uShare: { value: 0.8 } },
    fragmentShader: `varying vec2 vUv; uniform sampler2D uFrom; uniform vec2 uTexel; uniform float uShare;
      void main() { vec3 c = vec3(0.0); for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) c += texture2D(uFrom, vUv + uTexel * vec2(x, y)).rgb * (x == 0 ? 2.0 : 1.0) * (y == 0 ? 2.0 : 1.0); gl_FragColor = vec4(c / 16.0 * uShare, 1.0); }`,
  }));
  const last = new FullScreenQuad(new ShaderMaterial({
    vertexShader, depthTest: false, depthWrite: false,
    uniforms: { uFrame: { value: null }, uGlow: { value: null }, uBloom: { value: 0.2 }, uTime: { value: 0 }, uFringe: { value: 0 }, uSize: { value: new Vector2(1, 1) }, uFlash: { value: 0 } },
    fragmentShader: `varying vec2 vUv; uniform sampler2D uFrame, uGlow; uniform float uBloom, uTime, uFringe, uFlash; uniform vec2 uSize;
      // ACES film curve, fitted by Stephen Hill.
      vec3 film(vec3 c) {
        c = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777) * c;
        c = (c * (c + 0.0245786) - 0.000090537) / (c * (0.983729 * c + 0.4329510) + 0.238081);
        return clamp(mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602) * c, 0.0, 1.0);
      }
      float grain(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233)) + uTime * 7.13) * 43758.5453); }
      void main() {
        vec2 off = vUv - 0.5; float far = dot(off, off);
        vec3 c = uFringe > 0.0 ? vec3(texture2D(uFrame, vUv - off * far * uFringe).r, texture2D(uFrame, vUv).g, texture2D(uFrame, vUv + off * far * uFringe).b) : texture2D(uFrame, vUv).rgb;
        c += texture2D(uGlow, vUv).rgb * uBloom;
        c *= 1.0 - 0.95 * smoothstep(0.12, 0.62, far * (0.7 + 0.3 * uSize.x / uSize.y));
        c = film(c * (1.15 + uFlash));
        // Cool shadows, warm light.
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        c = mix(c * vec3(0.90, 0.99, 1.10) + vec3(0.000, 0.004, 0.008), c * vec3(1.03, 1.0, 0.955), smoothstep(0.0, 0.55, l));
        c = mix(vec3(l), c, 1.08);
        c = mix(c * 12.92, 1.055 * pow(max(c, 0.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
        c += (grain(floor(vUv * uSize)) - 0.5) * (0.034 - 0.02 * l);
        gl_FragColor = vec4(c, 1.0);
      }`,
  }));
  const set = (quad: FullScreenQuad) => (quad.material as ShaderMaterial).uniforms;
  let bloom = true, width = 4, height = 4;

  return {
    size(w: number, h: number, samples: number, glow: boolean) {
      width = Math.max(4, Math.round(w)); height = Math.max(4, Math.round(h)); bloom = glow;
      if (frame.samples !== samples) { frame.dispose(); frame = new WebGLRenderTarget(width, height, { type: HalfFloatType, samples }); } else frame.setSize(width, height);
      glows.forEach((target, i) => target.setSize(Math.max(2, width >> (i + 1)), Math.max(2, height >> (i + 1))));
      set(last).uSize.value.set(width, height);
      set(last).uFringe.value = glow && !reduced ? 0.006 : 0;
    },
    draw(scene: Scene, camera: PerspectiveCamera, time: number, flash: number) {
      renderer.setRenderTarget(frame);
      renderer.render(scene, camera);
      if (bloom) {
        let from = frame, size = new Vector2(width, height);
        glows.forEach((target, i) => {
          Object.assign(set(down).uFrom, { value: from.texture }); set(down).uTexel.value.set(1 / size.x, 1 / size.y); set(down).uFirst.value = i ? 0 : 1;
          renderer.setRenderTarget(target); down.render(renderer);
          from = target; size = new Vector2(target.width, target.height);
        });
        renderer.autoClear = false;
        for (let i = LEVELS - 1; i > 0; i--) {
          set(up).uFrom.value = glows[i].texture; set(up).uTexel.value.set(1 / glows[i].width, 1 / glows[i].height);
          renderer.setRenderTarget(glows[i - 1]); up.render(renderer);
        }
        renderer.autoClear = true;
      }
      const u = set(last);
      u.uFrame.value = frame.texture; u.uGlow.value = glows[0].texture; u.uBloom.value = bloom ? 0.16 : 0; u.uTime.value = reduced ? 0 : time % 60; u.uFlash.value = flash;
      renderer.setRenderTarget(null);
      last.render(renderer);
    },
  };
}

/** What the floor reflects: the scene seen from below, kept in ever softer copies for rougher spots. */
export function createMirror(renderer: WebGLRenderer) {
  const target = new WebGLRenderTarget(4, 4, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter });
  const eye = new PerspectiveCamera(), matrix = new Matrix4(), half = new Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1), forward = new Vector3(), goal = new Vector3(), view = new Vector4();
  return {
    texture: target.texture, matrix,
    size(w: number, h: number) { target.setSize(Math.max(4, Math.round(w)), Math.max(4, Math.round(h))); },
    draw(scene: Scene, camera: PerspectiveCamera) {
      camera.getWorldDirection(forward);
      eye.position.copy(camera.position).setY(-camera.position.y);
      goal.copy(camera.position).add(forward); goal.y = -goal.y;
      eye.up.set(0, 1, 0).applyQuaternion(camera.quaternion); eye.up.y = -eye.up.y;
      eye.lookAt(goal);
      eye.projectionMatrix.copy(camera.projectionMatrix); eye.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
      eye.updateMatrixWorld();
      matrix.copy(half).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);
      // The shadows drawn for the last picture still fit this one.
      const shadows = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
      renderer.getViewport(view); renderer.setRenderTarget(target); renderer.render(scene, eye);
      renderer.setRenderTarget(null); renderer.setViewport(view); renderer.shadowMap.autoUpdate = shadows;
    },
  };
}
export type Mirror = ReturnType<typeof createMirror>;
