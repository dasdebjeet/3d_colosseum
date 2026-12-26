import * as THREE from "three";


function createSouthernTravertineMaterial(source) {
  // A dedicated, multi-scale surface for the large exposed southern paving
  // units. Keep relief shallow: this is weathered dressed travertine, not rubble.
  const size = 256;
  const seed = 731;
  const hash = (x, y, salt = 0) => {
    const value = Math.sin(x * 127.1 + y * 311.7 + (seed + salt) * 74.7) * 43758.5453;
    return value - Math.floor(value);
  };
  const smooth = (t) => t * t * (3 - 2 * t);
  const noise = (x, y, cells, salt) => {
    const gx = x / size * cells;
    const gy = y / size * cells;
    const ix = Math.floor(gx);
    const iy = Math.floor(gy);
    const fx = smooth(gx - ix);
    const fy = smooth(gy - iy);
    const a = hash(ix, iy, salt);
    const b = hash(ix + 1, iy, salt);
    const c = hash(ix, iy + 1, salt);
    const d = hash(ix + 1, iy + 1, salt);
    const top = THREE.MathUtils.lerp(a, b, fx);
    const bottom = THREE.MathUtils.lerp(c, d, fx);
    return THREE.MathUtils.lerp(top, bottom, fy) - 0.5;
  };

  const pits = Array.from({ length: 54 }, (_, index) => ({
    x: hash(index, 0, 11) * size,
    y: hash(index, 1, 12) * size,
    radius: 1.2 + hash(index, 2, 13) * 3.8,
    strength: 0.35 + hash(index, 3, 14) * 0.55
  }));
  const marks = Array.from({ length: 17 }, (_, index) => ({
    x: hash(index, 4, 21) * size,
    y: hash(index, 5, 22) * size,
    angle: hash(index, 6, 23) * Math.PI,
    length: 9 + hash(index, 7, 24) * 20,
    width: 0.7 + hash(index, 8, 25) * 1.1
  }));

  const colorData = new Uint8Array(size * size * 4);
  const bumpData = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const broad = noise(x, y, 5, 31);
      const middle = noise(x, y, 19, 32);
      const grain = noise(x, y, 83, 33);
      const fine = hash(x, y, 34) - 0.5;
      let pit = 0;
      for (const feature of pits) {
        const dx = Math.min(Math.abs(x - feature.x), size - Math.abs(x - feature.x));
        const dy = Math.min(Math.abs(y - feature.y), size - Math.abs(y - feature.y));
        const distance = Math.sqrt(dx * dx + dy * dy);
        pit += feature.strength * Math.exp(-(distance * distance) / (feature.radius * feature.radius * 0.7));
      }
      let toolMark = 0;
      for (const mark of marks) {
        const dx = x - mark.x;
        const dy = y - mark.y;
        const along = dx * Math.cos(mark.angle) + dy * Math.sin(mark.angle);
        const across = -dx * Math.sin(mark.angle) + dy * Math.cos(mark.angle);
        if (Math.abs(along) < mark.length && Math.abs(across) < mark.width * 3) {
          toolMark = Math.max(toolMark, Math.exp(-(across * across) / (mark.width * mark.width)) *
            (1 - Math.abs(along) / mark.length) * 0.22);
        }
      }
      const surface = THREE.MathUtils.clamp(
        222 + broad * 34 + middle * 24 + grain * 15 + fine * 9 - pit * 27 - toolMark * 13,
        145, 250
      );
      const color = THREE.MathUtils.clamp(
        226 + broad * 25 + middle * 15 + grain * 8 + fine * 5 - pit * 10,
        185, 248
      );
      const index = (y * size + x) * 4;
      colorData[index] = color;
      colorData[index + 1] = color;
      colorData[index + 2] = color - (broad < 0 ? 1 : 0);
      colorData[index + 3] = 255;
      bumpData[index] = surface;
      bumpData[index + 1] = surface;
      bumpData[index + 2] = surface;
      bumpData[index + 3] = 255;
    }
  }

  const colorMap = new THREE.DataTexture(colorData, size, size, THREE.RGBAFormat);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.DataTexture(bumpData, size, size, THREE.RGBAFormat);
  bumpMap.colorSpace = THREE.NoColorSpace;
  for (const texture of [colorMap, bumpMap]) {
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(0.28, 0.28);
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.generateMipmaps = true;
    texture.needsUpdate = true;
  }

  const material = source.clone();
  material.map = colorMap;
  material.bumpMap = bumpMap;
  material.bumpScale = 0.14;
  material.color.set(0x92958f);
  material.roughness = 0.99;
  material.needsUpdate = true;
  return material;
}

// Connected, low masonry patchwork in the southern collapse sector.
// Keep the southern remnants in project space so their -Z sector aligns with the three surviving wall systems.
// Individual fractured stones interlock into one broad inner-to-outer
// southern ground patch crossing the middle-wall line; they are not isolated rubble islands or walls.
export function buildSouthernInterwallGroundRemnants(parent, materials, receivingDatum) {
  const remnants = new THREE.Group();
  remnants.name = "Southern collapse | continuous broken ground masonry between inner, middle and outer walls";

  const wallDepth = 2.8;
  // Match the bottom and top of the continuous wall bearing course exactly.
  const wallBaseBottomY = -0.2;
  const innerRx = receivingDatum.rx + 1.5;
  const innerRy = receivingDatum.ry + 1.5;
  const middleRx = receivingDatum.rx + 10.5;
  const middleRy = receivingDatum.ry + 10.5;
  const outerRx = receivingDatum.rx + 19.5;
  const outerRy = receivingDatum.ry + 19.5;

  const baseMaterial = createSouthernTravertineMaterial(materials.pale);
  const palette = [baseMaterial, baseMaterial.clone(), baseMaterial.clone(), baseMaterial.clone(), baseMaterial.clone()];
  palette[1].color.set(0x858b86);
  palette[2].color.set(0xa1a197);
  palette[3].color.set(0x777e7a);
  palette[4].color.set(0x99968b);

  const start = THREE.MathUtils.degToRad(195);
  const end = THREE.MathUtils.degToRad(345);
  const up = new THREE.Vector3(0, 1, 0);

  const hash = (index, salt = 0) => {
    const value = Math.sin((index + 1) * 127.1 + salt * 311.7) * 43758.5453;
    return value - Math.floor(value);
  };

  function buildCorridor(label, innerBoundaryRx, innerBoundaryRy, outerBoundaryRx, outerBoundaryRy, seedOffset) {
    const corridor = new THREE.Group();
    corridor.name = "Southern continuous broken masonry | " + label;

    const meanRadius = (
      (innerBoundaryRx + outerBoundaryRx) * 0.5 +
      (innerBoundaryRy + outerBoundaryRy) * 0.5
    ) * 0.5;
    // Keep each block as one uninterrupted trapezoidal mesh across the full radial gap.
    const targetBlockLength = 24.0;
    const angularStep = targetBlockLength / meanRadius;
    // Populate the entire southern collapse arc, continuously from one
    // surviving terminal end to the other. Every block spans inner-to-outer.
    const patchRanges = [[start, end]];
    let stoneCount = 0;

    for (const [patchIndex, [patchStart, patchEnd]] of patchRanges.entries()) {
      const segmentCount = Math.max(1, Math.ceil((patchEnd - patchStart) * meanRadius / targetBlockLength));
      const segmentAngle = (patchEnd - patchStart) / segmentCount;
      for (let column = 0; column < segmentCount; column += 1) {
        const seed = seedOffset * 100000 + patchIndex * 1000 + column + 500;
        const blockStart = patchStart + column * segmentAngle;
        const blockEnd = column === segmentCount - 1 ? patchEnd : blockStart + segmentAngle;
        const patchCenter = (blockStart + blockEnd) * 0.5;
        // Each adjoining block has matching angular boundaries at the inner
        // and outer ellipses, so the full southern corridor is populated
        // without leaving a central forecourt gap or radial strips.
        const clampedAngle = patchCenter;
        const meanRx = (innerBoundaryRx + outerBoundaryRx) * 0.5;
        const meanRy = (innerBoundaryRy + outerBoundaryRy) * 0.5;
        const innerHalfAngle = (blockEnd - blockStart) * 0.5;
        const outerHalfAngle = innerHalfAngle;
        const innerPoint = new THREE.Vector3(
          innerBoundaryRx * Math.cos(clampedAngle), 0,
          innerBoundaryRy * Math.sin(clampedAngle)
        );
        const outerPoint = new THREE.Vector3(
          outerBoundaryRx * Math.cos(clampedAngle), 0,
          outerBoundaryRy * Math.sin(clampedAngle)
        );
        const outward = outerPoint.clone().sub(innerPoint).normalize();
        const tangent = new THREE.Vector3(
          -meanRx * Math.sin(clampedAngle), 0,
          meanRy * Math.cos(clampedAngle)
        );
        tangent.addScaledVector(outward, -tangent.dot(outward)).normalize();
        const localOutward = outward.clone()
          .addScaledVector(tangent, -outward.dot(tangent)).normalize();
        const localOrigin = innerPoint.clone().add(outerPoint).multiplyScalar(0.5);
        const toLocal = (point) => {
          const delta = point.clone().sub(localOrigin);
          return new THREE.Vector2(delta.dot(tangent), delta.dot(localOutward));
        };
        const shape = new THREE.Shape();
        const arcSegments = 48;
        for (let i = 0; i <= arcSegments; i += 1) {
          const angle = blockStart + ((blockEnd - blockStart) * i) / arcSegments;
          const point = new THREE.Vector3(
            innerBoundaryRx * Math.cos(angle), 0,
            innerBoundaryRy * Math.sin(angle)
          );
          const local = toLocal(point);
          if (i === 0) shape.moveTo(local.x, local.y);
          else shape.lineTo(local.x, local.y);
        }
        for (let i = arcSegments; i >= 0; i -= 1) {
          const angle = blockStart + ((blockEnd - blockStart) * i) / arcSegments;
          const point = new THREE.Vector3(
            outerBoundaryRx * Math.cos(angle), 0,
            outerBoundaryRy * Math.sin(angle)
          );
          const local = toLocal(point);
          shape.lineTo(local.x, local.y);
        }
        shape.closePath();

        const radialGap = outerPoint.distanceTo(innerPoint);
        const depth = radialGap;
        // Match the vertical height of the continuous wall foundation base course (1.2 m) across every southern block.
        const height = 1.2;

        const geometry = new THREE.ExtrudeGeometry(shape, {
          depth: height,
          bevelEnabled: false,
          steps: 1,
          curveSegments: 1
        });
        geometry.computeVertexNormals();

        const stone = new THREE.Mesh(geometry, palette[stoneCount % palette.length]);
        stone.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(tangent, localOutward, up));
        stone.position.copy(localOrigin);
        // No random lift: the trapezoid starts at the wall-foundation bottom datum.
        stone.position.y = wallBaseBottomY;
        stone.name = "Southern large trapezoidal ground masonry | " + label + " | unit " + (column + 1);
        stone.castShadow = true;
        stone.receiveShadow = true;
        stone.userData = {
          type: "single curved trapezoidal ground-masonry unit",
          corridor: label,
          radialCourses: 1,
          connects: ["surviving inner-wall footing", "surviving outer-wall footing"],
          height,
          footprint: "one continuous curved trapezoid with sampled elliptical inner and outer edges spanning the full inner-to-outer corridor",
          radialDepth: depth,
          continuousPatchwork: true
        };
        corridor.add(stone);

        // Small square footing stones sit at the middle- and outer-wall
        // lines, while the main trapezoid remains one uninterrupted unit.
        const baseHeight = 0.30 + hash(seed, 22) * 0.16;
        const baseSize = 2.55 + hash(seed, 23) * 0.22;
        const wallBaseLocations = [
          // The middle-wall square is centred on its curved wall line.
          { label: "middle-wall", rx: middleRx, ry: middleRy, inwardOffset: 0 },
          // Keep the outer square centred on the outer-wall outline; the
          // trapezoid extends to the outer face of the wall beneath it.
          { label: "outer-wall", rx: outerRx, ry: outerRy, inwardOffset: 0 }
        ];
        for (const [baseIndex, wallBase] of wallBaseLocations.entries()) {
          const wallPoint = new THREE.Vector3(
            wallBase.rx * Math.cos(clampedAngle), 0,
            wallBase.ry * Math.sin(clampedAngle)
          );
          const localTangent = new THREE.Vector3(
            -wallBase.rx * Math.sin(clampedAngle), 0,
            wallBase.ry * Math.cos(clampedAngle)
          ).normalize();
          const baseOutward = new THREE.Vector3(
            Math.cos(clampedAngle) / wallBase.rx, 0,
            Math.sin(clampedAngle) / wallBase.ry
          ).normalize();
          const basePoint = wallPoint.addScaledVector(baseOutward, -wallBase.inwardOffset);
          const localBaseQuaternion = new THREE.Quaternion().setFromRotationMatrix(
            new THREE.Matrix4().makeBasis(localTangent, baseOutward, up)
          );
          const baseGeometry = new THREE.BoxGeometry(baseSize, baseSize, baseHeight);
          const base = new THREE.Mesh(baseGeometry, palette[(stoneCount + baseIndex + 2) % palette.length]);
          base.quaternion.copy(localBaseQuaternion);
          base.position.copy(basePoint);
          // Embed the square footing in the upper face of the large unit:
          // most of its height is buried, leaving a small raised stone face.
          base.position.y = stone.position.y + height - baseHeight * 0.32;
          base.name = "Southern square wall-footing stone | " + wallBase.label + " | unit " + (column + 1);
          base.castShadow = true;
          base.receiveShadow = true;
          base.userData = {
            type: "small square stone insert embedded within large trapezoidal unit",
            wall: wallBase.label,
            followsWallOutline: true,
            supports: "large single trapezoidal ground-masonry unit",
            footprint: "square, aligned to the local tangent and true normal of the wall ellipse"
          };
          corridor.add(base);
        }
        stoneCount += 1;
      }
    }

    corridor.userData = {
      type: "continuous broken ground masonry patchwork",
      corridor: label,
      radialCourses: 1,
      stoneCount,
      sectorDegrees: [195, 345],
      patchRangesDegrees: [[195, 345]],
      construction: "the full southern collapse arc is populated continuously from one surviving terminal end to the other with adjoining single-mesh curved trapezoidal blocks; every block spans the complete inner-to-outer wall gap and follows both elliptical boundaries; square stone inserts are embedded within each block at the middle- and outer-wall alignments"
    };
    remnants.add(corridor);
  }

  buildCorridor(
    "inner-to-outer",
    innerRx + wallDepth / 2,
    innerRy + wallDepth / 2,
    outerRx + wallDepth / 2,
    outerRy + wallDepth / 2,
    11
  );

  remnants.userData = {
    type: "southern continuous collapsed ground masonry",
    location: "continuous southern ground masonry spanning the complete inner-to-outer wall corridor from one terminal end to the other",
    sectorDegrees: [195, 345],
    corridorCount: 1,
    radialCourses: 1,
    archaeologicalDistinction: "large individual trapezoidal ancient ground-masonry units spanning from the inner wall to the outer wall continuously across the full southern collapse sector, distinct from modern forecourt paving and route markers",
    referenceRule: "populate the complete southern arc from one terminal end to the other with adjoining single-mesh curved trapezoidal units; every unit spans the full inner-to-outer wall gap; follow the circular/elliptical wall curvature and embed square stone inserts within each unit at the middle- and outer-wall alignments"
  };

  parent.add(remnants);
  return remnants;
}
