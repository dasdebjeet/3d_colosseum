import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const BATCHABLE_STATIC_TYPES = new Set(["ashlar mortar joint"]);

function geometryAttributeSignature(geometry) {
  return Object.entries(geometry.attributes)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, attribute]) =>
      `${name}:${attribute.itemSize}:${attribute.normalized ? 1 : 0}:${attribute.array.constructor.name}`
    )
    .join("|");
}

function isIdentityMatrix(matrix) {
  const e = matrix.elements;
  const epsilon = 1e-10;
  return Math.abs(e[0] - 1) < epsilon && Math.abs(e[1]) < epsilon &&
    Math.abs(e[2]) < epsilon && Math.abs(e[3]) < epsilon &&
    Math.abs(e[4]) < epsilon && Math.abs(e[5] - 1) < epsilon &&
    Math.abs(e[6]) < epsilon && Math.abs(e[7]) < epsilon &&
    Math.abs(e[8]) < epsilon && Math.abs(e[9]) < epsilon &&
    Math.abs(e[10] - 1) < epsilon && Math.abs(e[11]) < epsilon &&
    Math.abs(e[12]) < epsilon && Math.abs(e[13]) < epsilon &&
    Math.abs(e[14]) < epsilon && Math.abs(e[15] - 1) < epsilon;
}

function isFullGeometryDrawRange(geometry) {
  const range = geometry.drawRange;
  if (!range) return true;
  const count = geometry.index?.count ?? geometry.getAttribute("position")?.count ?? 0;
  return range.start === 0 && (range.count === Infinity || range.count === count);
}

export function batchStaticMasonryMeshes(roots) {
  const startedAt = performance.now();
  const geometryReferenceCounts = new Map();
  const parentInverses = new Map();
  const buckets = new Map();
  let candidateMeshes = 0;

  for (const root of roots) {
    root.updateMatrixWorld(true);
    root.traverse(object => {
      if (object.geometry) {
        geometryReferenceCounts.set(
          object.geometry,
          (geometryReferenceCounts.get(object.geometry) || 0) + 1
        );
      }
      if (!object.isMesh || object.isInstancedMesh || !object.geometry || !object.parent) return;
      const type = object.userData?.type;
      if (!BATCHABLE_STATIC_TYPES.has(type) || object.visible === false) return;
      if (!object.material || Array.isArray(object.material) || object.material.visible === false) return;
      if (object.children.length || object.isSkinnedMesh || object.morphTargetInfluences) return;
      if (object.customDepthMaterial || object.customDistanceMaterial) return;
      if (Object.values(object.geometry.morphAttributes || {}).some(attributes => attributes?.length)) return;
      if (Object.values(object.geometry.attributes).some(attribute => attribute.isInterleavedBufferAttribute)) return;
      if (!object.geometry.getAttribute("position") || !isFullGeometryDrawRange(object.geometry)) return;

      const parent = object.parent;
      let parentInverse = parentInverses.get(parent);
      if (!parentInverse) {
        parentInverse = new THREE.Matrix4().copy(parent.matrixWorld).invert();
        parentInverses.set(parent, parentInverse);
      }
      const localMatrix = new THREE.Matrix4().multiplyMatrices(parentInverse, object.matrixWorld);
      const identityTransform = isIdentityMatrix(localMatrix);
      const attributeSignature = geometryAttributeSignature(object.geometry);
      const key = [
        parent.uuid, type, object.material.uuid, attributeSignature,
        object.geometry.index ? "indexed" : "non-indexed",
        object.castShadow ? 1 : 0, object.receiveShadow ? 1 : 0,
        object.renderOrder, object.layers.mask, object.frustumCulled ? 1 : 0
      ].join("::");
      let bucket = buckets.get(key);
      if (!bucket) {
        bucket = {
          parent, type, material: object.material,
          castShadow: object.castShadow,
          receiveShadow: object.receiveShadow,
          renderOrder: object.renderOrder,
          layersMask: object.layers.mask,
          frustumCulled: object.frustumCulled,
          sources: []
        };
        buckets.set(key, bucket);
      }
      bucket.sources.push({ mesh: object, matrix: identityTransform ? null : localMatrix });
      candidateMeshes++;
    });
  }

  const removedSources = [];
  const batchesByType = {};
  let batchesCreated = 0;
  let estimatedDrawCallsSaved = 0;
  let failedBuckets = 0;

  for (const bucket of buckets.values()) {
    if (bucket.sources.length < 2) continue;
    const mergeInputs = [];
    const temporaryGeometries = [];
    let merged = null;
    try {
      for (const source of bucket.sources) {
        if (!source.matrix) {
          // Most decorative mortar strips are authored directly in their
          // parent group's coordinates. Pass those geometries straight to
          // mergeGeometries instead of cloning and transforming them.
          mergeInputs.push(source.mesh.geometry);
        } else {
          const geometry = source.mesh.geometry.clone();
          geometry.applyMatrix4(source.matrix);
          temporaryGeometries.push(geometry);
          mergeInputs.push(geometry);
        }
      }
      merged = mergeGeometries(mergeInputs, false);
    } catch (error) {
      console.warn("Static mortar batch skipped:", error);
    } finally {
      for (const geometry of temporaryGeometries) geometry.dispose();
    }
    if (!merged) {
      failedBuckets++;
      continue;
    }

    merged.computeBoundingBox();
    merged.computeBoundingSphere();
    const batch = new THREE.Mesh(merged, bucket.material);
    batch.name = `Batched ${bucket.type} | ${bucket.sources.length} pieces`;
    batch.castShadow = bucket.castShadow;
    batch.receiveShadow = bucket.receiveShadow;
    batch.renderOrder = bucket.renderOrder;
    batch.layers.mask = bucket.layersMask;
    batch.frustumCulled = bucket.frustumCulled;
    batch.userData = {
      type: bucket.type,
      staticBatch: true,
      sourceMeshCount: bucket.sources.length,
      sourceNameSamples: bucket.sources.slice(0, 12).map(source => source.mesh.name || "(unnamed)")
    };
    bucket.parent.add(batch);
    for (const source of bucket.sources) {
      source.mesh.parent.remove(source.mesh);
      removedSources.push(source.mesh);
    }
    batchesCreated++;
    batchesByType[bucket.type] = (batchesByType[bucket.type] || 0) + 1;
    estimatedDrawCallsSaved += (bucket.sources.length - 1) * (bucket.castShadow ? 2 : 1);
  }

  const removedGeometryCounts = new Map();
  for (const source of removedSources) {
    const geometry = source.geometry;
    removedGeometryCounts.set(geometry, (removedGeometryCounts.get(geometry) || 0) + 1);
  }
  let geometriesDisposed = 0;
  for (const [geometry, removedCount] of removedGeometryCounts) {
    if (removedCount === geometryReferenceCounts.get(geometry)) {
      geometry.dispose();
      geometriesDisposed++;
    }
  }

  return {
    candidateMeshes,
    meshesBatched: removedSources.length,
    batchesCreated,
    batchesByType,
    estimatedDrawCallsSaved,
    geometriesDisposed,
    failedBuckets,
    durationMs: Math.round(performance.now() - startedAt)
  };
}
