/**
 * Backlit view: the model as it looks with a light behind it (lithophanes, lamp shades,
 * suncatchers). Each pixel's wall thickness along the view ray is the distance from the
 * front face to the nearest back face behind it (taken back to the wall's own thickness);
 * light through it falls off as exp(−k·thickness), tinted by the part's colour.
 *
 * Two passes: the model's back faces into a depth texture, then its front faces with a
 * shader that reads it.
 */
import * as THREE from 'three';

/** How fast light fades through printed plastic, per mm (white PLA: about 5 % through 2.5 mm). */
export const ATTENUATION = 1.2;
/** A bright light: the thinnest walls (about 0.8 mm) come out nearly white. */
const EXPOSURE = 2.5;
/** A warm white, like an LED strip or a tealight. */
const LIGHT = new THREE.Color(1, 0.87, 0.7);

const vertex = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  varying vec3 vView;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vView = -mv.xyz;
    gl_Position = projectionMatrix * mv;
    #include <logdepthbuf_vertex>
  }
`;

const fragment = /* glsl */ `
  uniform sampler2D backDepth;
  uniform vec2 resolution;
  uniform float near;
  uniform float far;
  uniform float k;
  uniform vec3 tint;
  uniform float exposure;
  varying vec3 vView;
  float eyeDepth(float d) {
    float z = d * 2.0 - 1.0;
    return 2.0 * near * far / (far + near - z * (far - near));
  }
  void main() {
    float b = texture2D(backDepth, gl_FragCoord.xy / resolution).x;
    float t = b >= 1.0 ? 0.0 : max(0.0, eyeDepth(b) - eyeDepth(gl_FragCoord.z));
    // The wall's own thickness: the light sits behind the wall, not along the view, so a
    // wall seen at an angle is not darker for it.
    // Face normal from screen derivatives: large models carry no vertex normals.
    vec3 n = normalize(cross(dFdx(vView), dFdy(vView)));
    t *= max(0.25, abs(dot(n, normalize(vView))));
    gl_FragColor = vec4(tint * min(1.0, exposure * exp(-k * t)), 1.0);
    #include <colorspace_fragment>
  }
`;

export interface Backlit {
  /** Renders the scene's `model` lit from behind; the caller hides everything else. */
  render(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, model: THREE.Object3D, target?: THREE.WebGLRenderTarget | null): void;
  /** Drops the shaders made for meshes that are gone (after the model changes). */
  reset(): void;
  dispose(): void;
}

export function createBacklit(): Backlit {
  let rt: THREE.WebGLRenderTarget | null = null;
  const backOnly = new THREE.MeshBasicMaterial({ side: THREE.BackSide, colorWrite: false });
  const lit = new Map<THREE.Mesh, THREE.ShaderMaterial>();
  const size = new THREE.Vector2();

  function materialFor(mesh: THREE.Mesh): THREE.ShaderMaterial {
    let m = lit.get(mesh);
    if (!m) {
      const base = mesh.material as THREE.MeshStandardMaterial;
      const tint = LIGHT.clone().multiply(base.color ?? new THREE.Color(1, 1, 1));
      m = new THREE.ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: fragment,
        side: THREE.FrontSide,
        uniforms: {
          backDepth: { value: null },
          resolution: { value: new THREE.Vector2() },
          near: { value: 1 },
          far: { value: 1000 },
          k: { value: ATTENUATION },
          exposure: { value: EXPOSURE },
          tint: { value: tint },
        },
      });
      lit.set(mesh, m);
    }
    return m;
  }

  return {
    render(renderer, scene, camera, model, target = null) {
      if (target) size.set(target.width, target.height);
      else renderer.getDrawingBufferSize(size);
      if (!rt || rt.width !== size.x || rt.height !== size.y) {
        rt?.dispose();
        rt = new THREE.WebGLRenderTarget(size.x, size.y, { depthTexture: new THREE.DepthTexture(size.x, size.y), depthBuffer: true });
      }
      const meshes: THREE.Mesh[] = [];
      model.traverse((c) => {
        const m = c as THREE.Mesh;
        if (m.isMesh && m.visible && c.name !== 'edges') meshes.push(m);
      });
      const hiddenLines: THREE.Object3D[] = [];
      model.traverse((c) => {
        if (c.name === 'edges' && c.visible) {
          c.visible = false;
          hiddenLines.push(c);
        }
      });
      // Pass 1: the nearest back face of each pixel.
      const prevOverride = scene.overrideMaterial;
      scene.overrideMaterial = backOnly;
      renderer.setRenderTarget(rt);
      renderer.clear();
      renderer.render(scene, camera);
      scene.overrideMaterial = prevOverride;
      // Pass 2: the front faces, shaded by the wall behind them.
      const saved = meshes.map((m) => m.material);
      for (const m of meshes) {
        const mat = materialFor(m);
        mat.uniforms.backDepth!.value = rt.depthTexture;
        (mat.uniforms.resolution!.value as THREE.Vector2).copy(size);
        mat.uniforms.near!.value = camera.near;
        mat.uniforms.far!.value = camera.far;
        m.material = mat;
      }
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      meshes.forEach((m, i) => (m.material = saved[i]!));
      hiddenLines.forEach((c) => (c.visible = true));
    },
    reset() {
      for (const m of lit.values()) m.dispose();
      lit.clear();
    },
    dispose() {
      rt?.dispose();
      backOnly.dispose();
      for (const m of lit.values()) m.dispose();
      lit.clear();
    },
  };
}
