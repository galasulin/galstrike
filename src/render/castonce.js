// Instanced meshes with a shadow shader of their own (people, dogs) compile it when the first of them comes close enough to
// cast a shadow. castOnce() draws one instance of each behind the loading screen, shrunk to a point: nothing shows.
// Returns undo(). warmup.js cannot do it: renderer.compile() does not cover the shadow pass.
import * as THREE from 'three';

export function castOnce(scene) {
  const seen = new Set(), all = [];
  scene.traverse(o => {
    const d = o.isInstancedMesh && o.castShadow && o.customDepthMaterial;
    if (!d || seen.has(d)) return; seen.add(d);
    const m = new THREE.InstancedMesh(o.geometry, o.material, 1);
    m.setMatrixAt(0, new THREE.Matrix4().makeScale(0, 0, 0));
    m.name = 'castOnce'; m.customDepthMaterial = d; m.castShadow = true; m.receiveShadow = o.receiveShadow; m.frustumCulled = false;
    all.push(m);
  });
  if (all.length) scene.add(...all);
  return () => { for (const m of all) { scene.remove(m); m.dispose(); } };
}
