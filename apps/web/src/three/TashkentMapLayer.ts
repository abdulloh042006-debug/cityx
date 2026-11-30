import * as THREE from "three";

const METERS_TO_WORLD = 0.1;
const BUILDING_COLORS = ["#b89b7b", "#aab8bb", "#c8ad83", "#c3c7bd", "#828b8c", "#c5bfae", "#9ab2bc", "#8f9995"];
const ROAD_COLORS = ["#303a3c", "#414a4c", "#596265"];

type BuildingRecord = [number, number, string | number, string | number, number[]];
type RoadRecord = [number, number, number, number, string, number[]];
type InfrastructureRecord = [string, string, number, number, (number | string)?];
type PointOfInterestRecord = [string, string, number, number, string?];
type OSMCell = {
  b?: BuildingRecord[];
  r?: RoadRecord[];
  o?: InfrastructureRecord[];
  p?: PointOfInterestRecord[];
};
type OSMIndex = {
  cell: number;
  cells: string[];
  spawn?: [number, number, number, number];
  landmarks: Array<{ id: string; name: string; x: number; z: number }>;
  date?: string;
};

export type MapLandmarkSelection = { id: string; name: string };

export class TashkentMapLayer {
  readonly group = new THREE.Group();
  readonly landmarkMeshes = new Map<string, THREE.Group>();
  private index: OSMIndex | null = null;
  private availableCells = new Set<string>();
  private loadedCells = new Map<string, THREE.Group>();
  private pendingCells = new Map<string, AbortController>();
  private selectedCell = "";
  private disposed = false;
  private onStatus: (status: string) => void;
  private cameraRadius = 85;

  constructor(onStatus: (status: string) => void) {
    this.onStatus = onStatus;
    this.group.name = "cityx-openstreetmap-layer";
    this.addGroundPlane();
  }

  async load(): Promise<{ x: number; z: number }> {
    this.onStatus("Toshkent OSM xaritasi yuklanmoqda");
    const response = await fetch(`${import.meta.env.BASE_URL}map/index.json`, { cache: "force-cache" });
    if (!response.ok) throw new Error(`OSM xarita indeksi yuklanmadi (${response.status})`);
    const index = (await response.json()) as OSMIndex;
    if (!Number.isFinite(index.cell) || !Array.isArray(index.cells) || !Array.isArray(index.landmarks)) {
      throw new Error("OSM xarita indeksi noto‘g‘ri formatda");
    }
    this.index = index;
    this.availableCells = new Set(index.cells);
    this.addLandmarkMarkers(index.landmarks);
    this.onStatus(`OSM · ${index.cells.length.toLocaleString()} xarita katagi`);
    return { x: index.spawn?.[0] ?? 0, z: index.spawn?.[1] ?? 0 };
  }

  update(targetX: number, targetZ: number, cameraRadius: number): void {
    this.cameraRadius = cameraRadius;
    if (!this.index || this.disposed) return;

    // Keep dense OSM point markers hidden at city-wide zoom levels.
    const showPointMarkers = cameraRadius <= 120;
    for (const cell of this.loadedCells.values()) {
      const markers = cell.getObjectByName("osm-point-of-interest-markers");
      if (markers) markers.visible = showPointMarkers;
    }
    const cellSize = this.index.cell;
    const centerX = Math.floor((targetX / METERS_TO_WORLD) / cellSize);
    const centerZ = Math.floor((targetZ / METERS_TO_WORLD) / cellSize);
    const radius = Math.min(2, Math.max(1, Math.ceil((cameraRadius * 10) / (cellSize * 1.1))));
    const centerKey = `${centerX}_${centerZ}_${radius}`;
    this.updateLandmarkVisibility(targetX, targetZ, cameraRadius);
    if (centerKey === this.selectedCell) return;
    this.selectedCell = centerKey;

    const wanted = new Set<string>();
    for (let dx = -radius; dx <= radius; dx += 1) {
      for (let dz = -radius; dz <= radius; dz += 1) {
        const key = `${centerX + dx}_${centerZ + dz}`;
        if (!this.availableCells.has(key)) continue;
        wanted.add(key);
        if (!this.loadedCells.has(key) && !this.pendingCells.has(key)) this.loadCell(key);
      }
    }

    for (const [key, controller] of this.pendingCells) {
      if (!wanted.has(key)) controller.abort();
    }
    for (const [key, cell] of this.loadedCells) {
      const [x, z] = key.split("_").map(Number);
      if (Math.abs(x - centerX) > radius + 1 || Math.abs(z - centerZ) > radius + 1) {
        this.group.remove(cell);
        this.disposeTile(cell);
        this.loadedCells.delete(key);
      }
    }
  }

  private addGroundPlane(): void {
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(3900, 3500),
      new THREE.MeshStandardMaterial({ color: 0x26332f, roughness: 1, metalness: 0 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(350, -0.08, 225);
    ground.receiveShadow = true;
    ground.name = "cityx-map-ground";
    this.group.add(ground);
  }

  private addLandmarkMarkers(landmarks: OSMIndex["landmarks"]): void {
    const markerMaterial = new THREE.MeshStandardMaterial({ color: 0x5ce3d0, emissive: 0x0b665a, emissiveIntensity: 1.1, roughness: 0.25, metalness: 0.4 });
    const haloMaterial = new THREE.MeshBasicMaterial({ color: 0x4ddfcd, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false });

    for (const landmark of landmarks) {
      const marker = new THREE.Group();
      marker.name = `osm-landmark-${landmark.id}`;
      marker.position.set(landmark.x * METERS_TO_WORLD, 0, landmark.z * METERS_TO_WORLD);
      marker.userData.cityxLandmark = { id: landmark.id, name: landmark.name } satisfies MapLandmarkSelection;

      const halo = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.35, 28), haloMaterial);
      halo.rotation.x = -Math.PI / 2;
      halo.position.y = 0.03;
      const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, 2.4, 8), markerMaterial);
      beacon.position.y = 1.2;
      marker.add(halo, beacon);

      const labelCanvas = document.createElement("canvas");
      labelCanvas.width = 512;
      labelCanvas.height = 96;
      const context = labelCanvas.getContext("2d");
      if (context) {
        context.fillStyle = "rgba(8, 19, 25, 0.9)";
        context.beginPath();
        context.roundRect(4, 4, 504, 88, 28);
        context.fill();
        context.strokeStyle = "rgba(92, 227, 208, 0.58)";
        context.lineWidth = 3;
        context.stroke();
        context.fillStyle = "#ecf9f6";
        context.font = "600 34px Inter, Arial, sans-serif";
        context.textAlign = "center";
        context.textBaseline = "middle";
        context.fillText(landmark.name, 256, 49, 460);
      }
      const texture = new THREE.CanvasTexture(labelCanvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false, depthTest: false }));
      label.position.set(0, 4.2, 0);
      label.scale.set(20, 3.75, 1);
      marker.add(label);
      marker.visible = false;
      this.group.add(marker);
      this.landmarkMeshes.set(landmark.id, marker);
    }
  }

  private updateLandmarkVisibility(targetX: number, targetZ: number, cameraRadius: number): void {
    const maxDistance = Math.max(700, Math.min(2200, cameraRadius * 12));
    for (const landmark of this.landmarkMeshes.values()) {
      const dx = landmark.position.x - targetX;
      const dz = landmark.position.z - targetZ;
      landmark.visible = Math.hypot(dx, dz) <= maxDistance * METERS_TO_WORLD;
    }
  }

  private async loadCell(key: string): Promise<void> {
    const controller = new AbortController();
    this.pendingCells.set(key, controller);
    try {
      const response = await fetch(`${import.meta.env.BASE_URL}map/cells/${key}.json`, {
        signal: controller.signal,
        cache: "force-cache",
      });
      if (!response.ok) throw new Error(`Xarita katagi ${key} yuklanmadi (${response.status})`);
      const data = (await response.json()) as OSMCell;
      if (this.disposed || controller.signal.aborted) return;
      const group = this.buildCell(key, data);
      const pointMarkers = group.getObjectByName("osm-point-of-interest-markers");
      if (pointMarkers) pointMarkers.visible = this.cameraRadius <= 120;
      this.group.add(group);
      this.loadedCells.set(key, group);
    } catch (error) {
      if (!controller.signal.aborted && !this.disposed) this.onStatus("Ayrim OSM kataklari yuklanmadi");
    } finally {
      if (this.pendingCells.get(key) === controller) this.pendingCells.delete(key);
    }
  }

  private buildCell(key: string, data: OSMCell): THREE.Group {
    const group = new THREE.Group();
    group.name = `osm-cell-${key}`;
    const wallPositions: number[] = [];
    const wallColors: number[] = [];
    const roadPositions: number[] = [];
    const roadColors: number[] = [];

    const addVertex = (positions: number[], colors: number[], point: [number, number, number], color: THREE.Color): void => {
      positions.push(point[0], point[1], point[2]);
      colors.push(color.r, color.g, color.b);
    };
    const addTriangle = (positions: number[], colors: number[], a: [number, number, number], b: [number, number, number], c: [number, number, number], color: THREE.Color): void => {
      addVertex(positions, colors, a, color);
      addVertex(positions, colors, b, color);
      addVertex(positions, colors, c, color);
    };

    for (const building of data.b ?? []) {
      const [heightMeters, kind, wallValue, roofValue, flat] = building;
      const pointCount = Math.floor(flat.length / 2);
      if (pointCount < 3 || pointCount > 2000 || !Number.isFinite(heightMeters)) continue;
      const points: Array<[number, number]> = [];
      const contour: THREE.Vector2[] = [];
      for (let index = 0; index < pointCount; index += 1) {
        const x = flat[index * 2] * METERS_TO_WORLD;
        const z = flat[index * 2 + 1] * METERS_TO_WORLD;
        if (!Number.isFinite(x) || !Number.isFinite(z)) continue;
        points.push([x, z]);
        contour.push(new THREE.Vector2(x, z));
      }
      if (points.length < 3) continue;
      const height = Math.max(3, heightMeters) * METERS_TO_WORLD;
      const wallColor = this.resolveBuildingColor(wallValue, kind);
      const roofColor = this.resolveBuildingColor(roofValue, kind, 0.78);

      for (let index = 0; index < points.length; index += 1) {
        const nextIndex = (index + 1) % points.length;
        const [ax, az] = points[index];
        const [bx, bz] = points[nextIndex];
        const a: [number, number, number] = [ax, 0, az];
        const b: [number, number, number] = [bx, 0, bz];
        const upperA: [number, number, number] = [ax, height, az];
        const upperB: [number, number, number] = [bx, height, bz];
        addTriangle(wallPositions, wallColors, a, b, upperB, wallColor);
        addTriangle(wallPositions, wallColors, a, upperB, upperA, wallColor);
      }

      for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(contour, [])) {
        const roofPoint = (index: number): [number, number, number] => [contour[index].x, height, contour[index].y];
        addTriangle(wallPositions, wallColors, roofPoint(a), roofPoint(b), roofPoint(c), roofColor);
      }
    }

    for (const road of data.r ?? []) {
      const [kind, widthMeters, flags, layer, , flat] = road;
      if (flat.length < 4) continue;
      const color = new THREE.Color(ROAD_COLORS[Math.max(0, Math.min(2, kind))]);
      const halfWidth = Math.max(0.12, widthMeters * METERS_TO_WORLD * 0.5);
      const elevation = (flags & 2 ? 0.12 : flags & 4 ? -0.04 : 0.025) + Math.max(-2, Math.min(3, layer)) * 0.008;
      for (let index = 0; index + 3 < flat.length; index += 2) {
        const ax = flat[index] * METERS_TO_WORLD;
        const az = flat[index + 1] * METERS_TO_WORLD;
        const bx = flat[index + 2] * METERS_TO_WORLD;
        const bz = flat[index + 3] * METERS_TO_WORLD;
        const dx = bx - ax;
        const dz = bz - az;
        const length = Math.hypot(dx, dz);
        if (length < 0.02) continue;
        const nx = (-dz / length) * halfWidth;
        const nz = (dx / length) * halfWidth;
        const a: [number, number, number] = [ax + nx, elevation, az + nz];
        const b: [number, number, number] = [bx + nx, elevation, bz + nz];
        const c: [number, number, number] = [bx - nx, elevation, bz - nz];
        const d: [number, number, number] = [ax - nx, elevation, az - nz];
        addTriangle(roadPositions, roadColors, a, b, c, color);
        addTriangle(roadPositions, roadColors, a, c, d, color);
      }
    }

    if (wallPositions.length) {
      const geometry = this.createGeometry(wallPositions, wallColors);
      const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0.02, side: THREE.DoubleSide });
      const buildings = new THREE.Mesh(geometry, material);
      buildings.name = "osm-building-footprints";
      buildings.castShadow = false;
      buildings.receiveShadow = true;
      buildings.userData.cityxBuildingGeometry = true;
      group.add(buildings);
    }
    if (roadPositions.length) {
      const geometry = this.createGeometry(roadPositions, roadColors);
      const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0, side: THREE.DoubleSide });
      const roads = new THREE.Mesh(geometry, material);
      roads.name = "osm-road-segments";
      roads.receiveShadow = true;
      group.add(roads);
    }

    // OSM infrastructure (o) and POIs (p) are rendered as one instanced mesh per
    // 500 m cell. Names remain in the source data for the 2D map/search UI; these
    // compact 3D markers are visual indicators, not individually interactive objects.
    const pointRecords: Array<{ kind: string; category: string; x: number; z: number; source: "infrastructure" | "poi" }> = [];
    for (const record of data.o ?? []) {
      const [kind, , x, z] = record;
      if (Number.isFinite(x) && Number.isFinite(z)) {
        pointRecords.push({ kind, category: "", x, z, source: "infrastructure" });
      }
    }
    for (const record of data.p ?? []) {
      const [kind, , x, z, category = ""] = record;
      if (Number.isFinite(x) && Number.isFinite(z)) {
        pointRecords.push({ kind, category, x, z, source: "poi" });
      }
    }

    if (pointRecords.length > 0) {
      const geometry = new THREE.OctahedronGeometry(0.13, 0);
      const material = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.58,
        metalness: 0.08,
      });
      const markers = new THREE.InstancedMesh(geometry, material, pointRecords.length);
      markers.name = "osm-point-of-interest-markers";
      markers.userData.cityxPointOfInterestMarkers = true;
      markers.userData.pointCount = pointRecords.length;
      markers.castShadow = false;
      markers.receiveShadow = false;

      const dummy = new THREE.Object3D();
      const markerColor = new THREE.Color();
      pointRecords.forEach((point, index) => {
        const kind = point.kind.toLocaleLowerCase();
        const category = point.category.toLocaleLowerCase();
        const label = `${kind} ${category}`;

        if (/metro|entrance|station/.test(label)) {
          markerColor.set("#e9bd4a");
        } else if (/bus/.test(label)) {
          markerColor.set("#8dc7e7");
        } else if (/signal|traffic/.test(label)) {
          markerColor.set("#70d9ae");
        } else if (/pharmacy|dorixona/.test(label)) {
          markerColor.set("#98d18b");
        } else if (/mosque|masjid|place_of_worship/.test(label)) {
          markerColor.set("#74bda8");
        } else if (/restaurant|fast_food|fastfud|food/.test(label)) {
          markerColor.set("#ef9f63");
        } else if (/supermarket|shop|store|dokon/.test(label)) {
          markerColor.set("#8dc7e7");
        } else {
          markerColor.set(point.source === "infrastructure" ? "#e9bd4a" : "#58d7c6");
        }

        const isTransit = /metro|entrance|station/.test(label);
        const isSignal = /signal|traffic/.test(label);
        const scale = isTransit ? 1.55 : isSignal ? 1.15 : 1;
        dummy.position.set(point.x * METERS_TO_WORLD, 0.16, point.z * METERS_TO_WORLD);
        dummy.rotation.set(0, Math.PI / 4, 0);
        dummy.scale.setScalar(scale);
        dummy.updateMatrix();
        markers.setMatrixAt(index, dummy.matrix);
        markers.setColorAt(index, markerColor);
      });

      markers.instanceMatrix.needsUpdate = true;
      if (markers.instanceColor) markers.instanceColor.needsUpdate = true;
      markers.visible = this.cameraRadius <= 120;
      group.add(markers);
    }

    return group;
  }

  private resolveBuildingColor(value: string | number, kind: number, lightness = 1): THREE.Color {
    const fallback = BUILDING_COLORS[Math.max(0, Math.min(BUILDING_COLORS.length - 1, kind))];
    const color = new THREE.Color(typeof value === "string" && value ? value : fallback);
    return color.multiplyScalar(lightness);
  }

  private createGeometry(positions: number[], colors: number[]): THREE.BufferGeometry {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    return geometry;
  }

  private disposeTile(tile: THREE.Group): void {
    const geometries = new Set<THREE.BufferGeometry>();
    const materials = new Set<THREE.Material>();
    tile.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (mesh.geometry && !geometries.has(mesh.geometry)) {
        mesh.geometry.dispose();
        geometries.add(mesh.geometry);
      }
      if (mesh.material) {
        const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const material of list) materials.add(material);
      }
      if (object instanceof THREE.Sprite) object.material.map?.dispose();
    });
    for (const material of materials) material.dispose();
  }

  getBuildingMeshes(): THREE.Mesh[] {
    const meshes: THREE.Mesh[] = [];
    for (const tile of this.loadedCells.values()) {
      tile.traverse((object) => {
        const mesh = object as THREE.Mesh;
        if (mesh.userData.cityxBuildingGeometry) meshes.push(mesh);
      });
    }
    return meshes;
  }

  getDate(): string | null {
    return this.index?.date ?? null;
  }

  dispose(): void {
    this.disposed = true;
    for (const controller of this.pendingCells.values()) controller.abort();
    this.pendingCells.clear();
    this.loadedCells.clear();
    this.landmarkMeshes.clear();
    this.disposeTile(this.group);
    this.group.clear();
  }
}
