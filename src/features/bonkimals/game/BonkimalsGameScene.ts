import * as THREE from 'three';
import type { RoomSnapshot, PlayerSnapshot, HazardSnapshot, GroundItemSnapshot, GhostSnapshot } from '../types/protocol';

export interface GameSceneConfig {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
}

export class BonkimalsGameScene {
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private playerMeshes: Map<string, THREE.Group> = new Map();
  private hazardMeshes: Map<string, THREE.Mesh> = new Map();
  private groundItemMeshes: Map<string, THREE.Mesh> = new Map();
  private ghostMeshes: Map<string, THREE.Mesh> = new Map();
  private animationId: number | null = null;
  private lastTimestamp = 0;
  private interpolatedSnapshots: RoomSnapshot[] = [];

  constructor(private config: GameSceneConfig) {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(75, config.width / config.height, 0.1, 1000);
    this.renderer = new THREE.WebGLRenderer({ 
      canvas: config.canvas, 
      antialias: true,
      alpha: true 
    });
    
    this.initScene();
    this.setupResize();
  }

  private initScene(): void {
    this.renderer.setSize(this.config.width, this.config.height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;

    // Camera position for 3D arena view
    this.camera.position.set(0, 15, 20);
    this.camera.lookAt(0, 0, 0);

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    this.scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 1.0);
    directionalLight.position.set(10, 20, 10);
    directionalLight.castShadow = true;
    directionalLight.shadow.mapSize.width = 2048;
    directionalLight.shadow.mapSize.height = 2048;
    directionalLight.shadow.camera.near = 0.5;
    directionalLight.shadow.camera.far = 50;
    directionalLight.shadow.camera.left = -20;
    directionalLight.shadow.camera.right = 20;
    directionalLight.shadow.camera.top = 20;
    directionalLight.shadow.camera.bottom = -20;
    this.scene.add(directionalLight);

    // Ground plane
    const groundGeometry = new THREE.PlaneGeometry(50, 50);
    const groundMaterial = new THREE.MeshStandardMaterial({ 
      color: 0x8b7355,
      roughness: 0.8,
      metalness: 0.1,
    });
    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);

    // Arena boundary walls
    this.createArenaWalls();
  }

  private createArenaWalls(): void {
    const wallMaterial = new THREE.MeshStandardMaterial({
      color: 0x6b5b4a,
      roughness: 0.7,
      metalness: 0.2,
      transparent: true,
      opacity: 0.3,
    });

    const wallHeight = 5;
    const wallThickness = 0.5;
    const arenaSize = 20;

    // Four walls
    const walls = [
      { pos: [0, wallHeight / 2, -arenaSize / 2], rot: [0, 0, 0], scale: [arenaSize, wallHeight, wallThickness] },
      { pos: [0, wallHeight / 2, arenaSize / 2], rot: [0, 0, 0], scale: [arenaSize, wallHeight, wallThickness] },
      { pos: [-arenaSize / 2, wallHeight / 2, 0], rot: [0, Math.PI / 2, 0], scale: [arenaSize, wallHeight, wallThickness] },
      { pos: [arenaSize / 2, wallHeight / 2, 0], rot: [0, Math.PI / 2, 0], scale: [arenaSize, wallHeight, wallThickness] },
    ];

    walls.forEach(wall => {
      const geometry = new THREE.BoxGeometry(1, 1, 1);
      const mesh = new THREE.Mesh(geometry, wallMaterial);
      mesh.position.set(wall.pos[0], wall.pos[1], wall.pos[2]);
      mesh.rotation.set(wall.rot[0], wall.rot[1], wall.rot[2]);
      mesh.scale.set(wall.scale[0], wall.scale[1], wall.scale[2]);
      mesh.receiveShadow = true;
      this.scene.add(mesh);
    });
  }

  private setupResize(): void {
    window.addEventListener('resize', () => {
      this.config.width = this.config.canvas.clientWidth;
      this.config.height = this.config.canvas.clientHeight;
      this.camera.aspect = this.config.width / this.config.height;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(this.config.width, this.config.height);
    });
  }

  public update(snapshot: RoomSnapshot): void {
    this.interpolatedSnapshots.push(snapshot);
    if (this.interpolatedSnapshots.length > 2) {
      this.interpolatedSnapshots.shift();
    }
  }

  public render(timestamp: number): void {
    const deltaTime = (timestamp - this.lastTimestamp) / 1000;
    this.lastTimestamp = timestamp;

    this.interpolateAndRender(deltaTime);
    this.renderer.render(this.scene, this.camera);

    this.animationId = requestAnimationFrame((ts) => this.render(ts));
  }

  private interpolateAndRender(deltaTime: number): void {
    if (this.interpolatedSnapshots.length < 2) return;

    const [prev, current] = this.interpolatedSnapshots;
    const alpha = Math.min(deltaTime * 30, 1); // 30Hz tick rate

    // Update players
    current.players.forEach(player => {
      let mesh = this.playerMeshes.get(player.id);
      if (!mesh) {
        mesh = this.createPlayerMesh(player);
        this.playerMeshes.set(player.id, mesh);
        this.scene.add(mesh);
      }

      const prevPlayer = prev.players.find(p => p.id === player.id);
      if (prevPlayer) {
        this.interpolatePlayerMesh(mesh, prevPlayer, player, alpha);
      } else {
        this.setPlayerMeshTransform(mesh, player);
      }

      this.updatePlayerVisualState(mesh, player);
    });

    // Remove players no longer in snapshot
    const currentPlayerIds = new Set(current.players.map(p => p.id));
    this.playerMeshes.forEach((mesh, id) => {
      if (!currentPlayerIds.has(id)) {
        this.scene.remove(mesh);
        this.playerMeshes.delete(id);
      }
    });

    // Update hazards
    this.updateHazards(current);
    this.updateGroundItems(current);
    this.updateGhosts(current);
  }

  private createPlayerMesh(player: PlayerSnapshot): THREE.Group {
    const group = new THREE.Group();

    // Body (plushie shape)
    const bodyGeometry = new THREE.CapsuleGeometry(0.5, 1.0, 8, 16);
    const bodyMaterial = new THREE.MeshStandardMaterial({
      color: this.getPlushieColor(player.plushie_type),
      roughness: 0.9,
      metalness: 0.0,
    });
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    body.position.y = 1.0;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // Head
    const headGeometry = new THREE.SphereGeometry(0.45, 16, 16);
    const headMaterial = new THREE.MeshStandardMaterial({
      color: this.getPlushieColor(player.plushie_type),
      roughness: 0.9,
      metalness: 0.0,
    });
    const head = new THREE.Mesh(headGeometry, headMaterial);
    head.position.y = 1.9;
    head.castShadow = true;
    group.add(head);

    // Eyes
    const eyeGeometry = new THREE.SphereGeometry(0.08, 8, 8);
    const eyeMaterial = new THREE.MeshBasicMaterial({ color: 0x1a1a1a });
    const leftEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
    leftEye.position.set(-0.15, 1.95, 0.35);
    const rightEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
    rightEye.position.set(0.15, 1.95, 0.35);
    group.add(leftEye, rightEye);

    // Name label (will be added as sprite)
    this.addNameLabel(group, player.name);

    return group;
  }

  private getPlushieColor(plushieType: string): number {
    const colors: Record<string, number> = {
      'bunny': 0xffb6c1,
      'bear': 0x8b7355,
      'cat': 0xffa07a,
      'dog': 0xdeb887,
      'panda': 0xffffff,
      'fox': 0xff8c00,
      'raccoon': 0x808080,
      'default': 0xffb6c1,
    };
    return colors[plushieType.toLowerCase()] || colors.default;
  }

  private addNameLabel(group: THREE.Group, name: string): void {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d')!;
    canvas.width = 256;
    canvas.height = 64;
    context.font = 'bold 32px Inter, sans-serif';
    context.fillStyle = '#1a1a1a';
    context.textAlign = 'center';
    context.fillText(name, 128, 40);

    const texture = new THREE.CanvasTexture(canvas);
    const spriteMaterial = new THREE.SpriteMaterial({ map: texture, transparent: true });
    const sprite = new THREE.Sprite(spriteMaterial);
    sprite.position.y = 2.8;
    sprite.scale.set(3, 0.75, 1);
    group.add(sprite);
  }

  private setPlayerMeshTransform(mesh: THREE.Group, player: PlayerSnapshot): void {
    mesh.position.set(
      player.position[0],
      player.position[1],
      player.position[2]
    );
    mesh.quaternion.set(
      player.rotation[0],
      player.rotation[1],
      player.rotation[2],
      player.rotation[3]
    );
  }

  private interpolatePlayerMesh(
    mesh: THREE.Group,
    prev: PlayerSnapshot,
    current: PlayerSnapshot,
    alpha: number
  ): void {
    const position = new THREE.Vector3().lerpVectors(
      new THREE.Vector3(...prev.position),
      new THREE.Vector3(...current.position),
      alpha
    );
    mesh.position.copy(position);

    const quat = new THREE.Quaternion().slerpQuaternions(
      new THREE.Quaternion(...prev.rotation),
      new THREE.Quaternion(...current.rotation),
      alpha
    );
    mesh.quaternion.copy(quat);
  }

  private updatePlayerVisualState(mesh: THREE.Group, player: PlayerSnapshot): void {
    const body = mesh.children[0] as THREE.Mesh;
    const material = body.material as THREE.MeshStandardMaterial;
    
    // Color changes based on state
    switch (player.state) {
      case 'eliminated':
        material.color.setHex(0x444444);
        mesh.visible = false;
        break;
      case 'ghost':
        material.transparent = true;
        material.opacity = 0.3;
        material.color.setHex(0xaaaaaa);
        break;
      case 'stunned':
        material.color.setHex(0xffff00);
        break;
      case 'ragdoll':
        material.color.setHex(0xff6666);
        break;
      default:
        material.transparent = false;
        material.opacity = 1.0;
        material.color.setHex(this.getPlushieColor(player.plushie_type));
    }
  }

  private updateHazards(snapshot: RoomSnapshot): void {
    const currentHazardIds = new Set(snapshot.hazards.map(h => h.id));

    snapshot.hazards.forEach(hazard => {
      let mesh = this.hazardMeshes.get(hazard.id);
      if (!mesh) {
        mesh = this.createHazardMesh(hazard);
        this.hazardMeshes.set(hazard.id, mesh);
        this.scene.add(mesh);
      }

      mesh.position.set(hazard.position[0], hazard.position[1], hazard.position[2]);
      mesh.quaternion.set(hazard.rotation[0], hazard.rotation[1], hazard.rotation[2], hazard.rotation[3]);
      mesh.scale.set(hazard.scale[0], hazard.scale[1], hazard.scale[2]);
      mesh.visible = hazard.active;
    });

    this.hazardMeshes.forEach((mesh, id) => {
      if (!currentHazardIds.has(id)) {
        this.scene.remove(mesh);
        this.hazardMeshes.delete(id);
      }
    });
  }

  private createHazardMesh(hazard: HazardSnapshot): THREE.Mesh {
    let geometry: THREE.BufferGeometry;
    let material: THREE.Material;

    switch (hazard.hazard_type) {
      case 'steamer':
        geometry = new THREE.CylinderGeometry(1, 1, 3, 16);
        material = new THREE.MeshStandardMaterial({
          color: 0x8888ff,
          transparent: true,
          opacity: 0.6,
          emissive: 0x4444ff,
        });
        break;
      case 'moving_lid':
        geometry = new THREE.BoxGeometry(4, 0.5, 4);
        material = new THREE.MeshStandardMaterial({ color: 0x8b7355 });
        break;
      case 'tilt_platform':
        geometry = new THREE.BoxGeometry(6, 0.3, 6);
        material = new THREE.MeshStandardMaterial({ color: 0x6b5b4a });
        break;
      default:
        geometry = new THREE.BoxGeometry(2, 2, 2);
        material = new THREE.MeshStandardMaterial({ color: 0xff00ff });
    }

    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  private updateGroundItems(snapshot: RoomSnapshot): void {
    const currentItemIds = new Set(snapshot.ground_items.map(i => i.id));

    snapshot.ground_items.forEach(item => {
      let mesh = this.groundItemMeshes.get(item.id);
      if (!mesh) {
        mesh = this.createGroundItemMesh(item);
        this.groundItemMeshes.set(item.id, mesh);
        this.scene.add(mesh);
      }

      mesh.position.set(item.position[0], item.position[1], item.position[2]);
      mesh.quaternion.set(item.rotation[0], item.rotation[1], item.rotation[2], item.rotation[3]);
      mesh.visible = !item.held_by;
    });

    this.groundItemMeshes.forEach((mesh, id) => {
      if (!currentItemIds.has(id)) {
        this.scene.remove(mesh);
        this.groundItemMeshes.delete(id);
      }
    });
  }

  private createGroundItemMesh(item: GroundItemSnapshot): THREE.Mesh {
    let geometry: THREE.BufferGeometry;

    switch (item.item_type) {
      case 'bomb':
        geometry = new THREE.SphereGeometry(0.3, 16, 16);
        break;
      case 'health_pack':
        geometry = new THREE.BoxGeometry(0.5, 0.5, 0.5);
        break;
      case 'speed_boost':
        geometry = new THREE.ConeGeometry(0.3, 0.6, 8);
        break;
      default:
        geometry = new THREE.BoxGeometry(0.5, 0.5, 0.5);
    }

    const material = new THREE.MeshStandardMaterial({ 
      color: 0xffd700,
      emissive: 0x886600,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true;
    return mesh;
  }

  private updateGhosts(snapshot: RoomSnapshot): void {
    const currentGhostIds = new Set(snapshot.ghosts.map(g => g.id));

    snapshot.ghosts.forEach(ghost => {
      let mesh = this.ghostMeshes.get(ghost.id);
      if (!mesh) {
        mesh = this.createGhostMesh(ghost);
        this.ghostMeshes.set(ghost.id, mesh);
        this.scene.add(mesh);
      }

      mesh.position.set(ghost.position[0], ghost.position[1], ghost.position[2]);
      const ghostMaterial = mesh.material as THREE.MeshBasicMaterial;
      ghostMaterial.opacity = 0.3 + Math.sin(Date.now() * 0.005) * 0.1;
    });

    this.ghostMeshes.forEach((mesh, id) => {
      if (!currentGhostIds.has(id)) {
        this.scene.remove(mesh);
        this.ghostMeshes.delete(id);
      }
    });
  }

  private createGhostMesh(_ghost: GhostSnapshot): THREE.Mesh {
    const geometry = new THREE.SphereGeometry(0.6, 16, 16);
    const material = new THREE.MeshBasicMaterial({
      color: 0xaaaaaa,
      transparent: true,
      opacity: 0.3,
      side: THREE.DoubleSide,
    });
    return new THREE.Mesh(geometry, material);
  }

  public start(): void {
    this.lastTimestamp = performance.now();
    this.animationId = requestAnimationFrame((ts) => this.render(ts));
  }

  public stop(): void {
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
  }

  public dispose(): void {
    this.stop();
    this.renderer.dispose();
    this.scene.clear();
  }

  public getRenderer(): THREE.WebGLRenderer {
    return this.renderer;
  }

  public getCamera(): THREE.PerspectiveCamera {
    return this.camera;
  }
}