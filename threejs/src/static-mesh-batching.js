import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const BATCHABLE_STATIC_TYPES = new Set([
  "ashlar mortar joint",
  "radial brick arch voussoir"
]);
const ANGULAR_SECTORS = 12;

function geometryAttributeSignature(geometry) {
  return Object.entries(geometry.attributes)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, attribute]) =>
      `${name}:${attribute.itemSize}:${attribute.normalized ? 1 : 0}:${attribute.array.constructor.name}`
    )
    .join("|");
}

function getAngularSector(mesh) {
  const geometry = mesh.geometry;
  if (!geometry.boundingSphere) geometry.computeBoundingSphere();
  const center = geometry.boundingSphere?.center?.clone() ?? new THREE.Vector3();
  center.applyMatrix4(mesh.matrixWorld);
  const angle = Math.atan2(center.z, center.x);
  return Math.max(0, Math.min(
    ANGULAR_SECTORS - 1,
    Math.floor(((angle + Math.PI) / (Math.PI * 2)) * ANGULAR_SECTORS)
  ));
}

function isFullGeometryDrawRange(geometry) {
  const range = geometry.drawRange;
  if (!range) return true;
  const count = geometry.index?.count ?? geometry.getAttribute("position")?.count ?? 0;
  return range.start === 0 && (range.count === Infinity || range.count === count);
}

export function batchStaticMasonryMeshes(roots) {
  const geometryReferenceCounts = new Map();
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
      // Object3D supplies default no-op render hooks, so testing these
      // properties for truthiness would reject every ordinary Mesh.
      // These two masonry categories have no custom per-object render hooks.
      if (object.customDepthMaterial || object.customDistanceMaterial) return;
      if (Object.values(object.geometry.morphAttributes || {}).some(attributes => attributes?.length)) return;
      if (Object.values(object.geometry.attributes).some(attribute => attribute.isInterleavedBufferAttribute)) return;
      if (!object.geometry.getAttribute("position") || !isFullGeometryDrawRange(object.geometry)) return;

      const parent = object.parent;
      const parentInverse = new THREE.Matrix4().copy(parent.matrixWorld).invert();
      const localMatrix = new THREE.Matrix4().multiplyMatrices(parentInverse, object.matrixWorld);
      if (localMatrix.determinant() < 0) return;

      const sector = getAngularSector(object);
      const attributeSignature = geometryAttributeSignature(object.geometry);
      const indexed = Boolean(object.geometry.index);
      const key = [
        parent.uuid, type, object.material.uuid, attributeSignature,
        indexed ? "indexed" : "non-indexed",
        object.castShadow ? 1 : 0, object.receiveShadow ? 1 : 0,
        object.renderOrder, object.layers.mask, object.frustumCulled ? 1 : 0,
        sector
      ].join("::");
      let bucket = buckets.get(key);
      if (!bucket) {
        bucket = {
          parent, type, material: object.material, sector,
          castShadow: object.castShadow,
          receiveShadow: object.receiveShadow,
          renderOrder: object.renderOrder,
          layersMask: object.layers.mask,
          frustumCulled: object.frustumCulled,
          sources: []
        };
        buckets.set(key, bucket);
      }
      bucket.sources.push({ mesh: object, matrix: localMatrix });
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
    const transformedGeometries = [];
    let merged = null;
    try {
      for (const source of bucket.sources) {
        const geometry = source.mesh.geometry.clone();
        geometry.applyMatrix4(source.matrix);
        transformedGeometries.push(geometry);
      }
      merged = mergeGeometries(transformedGeometries, false);
    } catch (error) {
      console.warn("Static masonry batch skipped:", bucket.type, error);
    } finally {
      for (const geometry of transformedGeometries) geometry.dispose();
    }
    if (!merged) {
      failedBuckets++;
      continue;
    }
    merged.computeBoundingBox();
    merged.computeBoundingSphere();
    const batch = new THREE.Mesh(merged, bucket.material);
    batch.name = `Batched ${bucket.type} | sector ${bucket.sector + 1} | ${bucket.sources.length} pieces`;
    batch.castShadow = bucket.castShadow;
    batch.receiveShadow = bucket.receiveShadow;
    batch.renderOrder = bucket.renderOrder;
    batch.layers.mask = bucket.layersMask;
    batch.frustumCulled = bucket.frustumCulled;
    batch.userData = {
      type: bucket.type,
      staticBatch: true,
      sourceMeshCount: bucket.sources.length,
      angularSector: bucket.sector + 1,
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
    angularSectors: ANGULAR_SECTORS
  };
}
