import { useRef, useEffect } from 'react';
import * as THREE from 'three';
import { useSetAtom } from 'jotai';
import {
  roomChainAtom,
  hasKeyAtom,
  flashMessageAtom,
} from '../atoms/gameAtoms';
import {
  registerInteractable,
  unregisterInteractable,
} from '../game/systems/useInteraction';
import DoorMesh from './DoorMesh';
import { playSound } from '../game/systems/useAudio';
import type { RoomInstance, LightConfig, RoomTemplate } from '../types';

type Props = {
  room: RoomInstance;
  collidables: React.MutableRefObject<THREE.Object3D[]>;
  onRoomAdvance: () => void;
};

const WALL_T = 0.25; // wall thickness
const DOOR_W = 1.6;
const DOOR_H = 2.4;
const EPS = 0.5;

// Determines which walls have door openings
function wallOpenings(t: RoomTemplate) {
  const hw = t.size.x / 2;
  const hd = t.size.z / 2;
  const offsets = [t.entryOffset, t.exitOffset];
  return {
    N: offsets.some((o) => Math.abs(o.z + hd) < EPS), // z ≈ -hd
    S: offsets.some((o) => Math.abs(o.z - hd) < EPS), // z ≈ +hd
    E: offsets.some((o) => Math.abs(o.x - hw) < EPS), // x ≈ +hw
    W: offsets.some((o) => Math.abs(o.x + hw) < EPS), // x ≈ -hw
  };
}

// Door faces perpendicular to the wall. West wall gets -PI/2 so the hinge swings outward.
function doorRotY(offset: THREE.Vector3, hw: number, _hd: number): number {
  if (Math.abs(offset.x - hw) < EPS) return Math.PI / 2; // east wall
  if (Math.abs(offset.x + hw) < EPS) return -Math.PI / 2; // west wall
  return 0; // north / south wall
}

type WallSegProps = {
  wallLen: number;
  roomH: number;
  color: string;
  position: [number, number, number];
  rotY?: number;
  hasOpening: boolean;
};

function WallSeg({
  wallLen,
  roomH,
  color,
  position,
  rotY = 0,
  hasOpening,
}: WallSegProps) {
  const mat = <meshStandardMaterial color={color} roughness={0.9} />;

  if (!hasOpening) {
    return (
      <mesh
        position={position}
        rotation={[0, rotY, 0]}
        receiveShadow
        userData={{ collidable: true }}
      >
        <boxGeometry args={[wallLen, roomH, WALL_T]} />
        {mat}
      </mesh>
    );
  }

  const sideW = (wallLen - DOOR_W) / 2;
  const topH = roomH - DOOR_H;

  // Group placed at y=0 so child meshes use floor-relative y coordinates directly
  return (
    <group position={[position[0], 0, position[2]]} rotation={[0, rotY, 0]}>
      {sideW > 0.01 && (
        <mesh
          position={[-(DOOR_W / 2 + sideW / 2), roomH / 2, 0]}
          receiveShadow
          userData={{ collidable: true }}
        >
          <boxGeometry args={[sideW, roomH, WALL_T]} />
          {mat}
        </mesh>
      )}
      {sideW > 0.01 && (
        <mesh
          position={[DOOR_W / 2 + sideW / 2, roomH / 2, 0]}
          receiveShadow
          userData={{ collidable: true }}
        >
          <boxGeometry args={[sideW, roomH, WALL_T]} />
          {mat}
        </mesh>
      )}
      {topH > 0.01 && (
        <mesh
          position={[0, DOOR_H + topH / 2, 0]}
          receiveShadow
          userData={{ collidable: true }}
        >
          <boxGeometry args={[DOOR_W, topH, WALL_T]} />
          {mat}
        </mesh>
      )}
    </group>
  );
}

function RoomLight({ cfg }: { cfg: LightConfig }) {
  const pos = cfg.position as [number, number, number];
  if (cfg.type === 'point') {
    return (
      <pointLight
        position={pos}
        color={cfg.color}
        intensity={cfg.intensity}
        distance={cfg.distance ?? 20}
        decay={0}
      />
    );
  }
  return null;
}

export default function RoomMesh({ room, collidables }: Props) {
  const {
    template,
    worldPosition: wp,
    worldRotationY: rotY,
    lockType,
    exitUnlocked,
    roomNumber,
  } = room;
  const { size } = template;

  const groupRef = useRef<THREE.Group>(null!);
  const setRoomChain = useSetAtom(roomChainAtom);
  const setFlash = useSetAtom(flashMessageAtom);
  const setHasKey = useSetAtom(hasKeyAtom);

  // Collect collidables — skip meshes marked nonCollidable (key, lever handle, etc.)
  useEffect(() => {
    if (!groupRef.current) return;
    const meshes: THREE.Object3D[] = [];
    groupRef.current.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh && !obj.userData.nonCollidable)
        meshes.push(obj);
    });
    collidables.current = [
      ...collidables.current.filter((o) => !meshes.includes(o)),
      ...meshes,
    ];
    return () => {
      collidables.current = collidables.current.filter(
        (o) => !meshes.includes(o),
      );
    };
  });

  // Lever
  const leverId = `lever-${roomNumber}`;
  const leverMeshRef = useRef<THREE.Mesh>(null!);
  useEffect(() => {
    if (lockType !== 'lever' || !leverMeshRef.current) return;
    registerInteractable({
      id: leverId,
      object: leverMeshRef.current,
      label: 'Потянуть рычаг',
      onInteract: () => {
        setRoomChain((prev) =>
          prev.map((r) =>
            r.roomNumber === roomNumber
              ? { ...r, leverStates: [true], exitUnlocked: true }
              : r,
          ),
        );
        playSound('lever');
        setFlash('Дверь открыта!');
      },
    });
    return () => unregisterInteractable(leverId);
  }, [lockType, roomNumber]);

  // Key pickup — visibility and interaction driven by per-room keyCollected, not global hasKey
  const keyId = `key-${roomNumber}`;
  const keyMeshRef = useRef<THREE.Mesh>(null!);
  useEffect(() => {
    if (lockType !== 'key' || room.keyCollected || !keyMeshRef.current) return;
    registerInteractable({
      id: keyId,
      object: keyMeshRef.current,
      label: 'Подобрать ключ',
      onInteract: () => {
        setHasKey(true);
        playSound('keyPickup');
        setFlash('Ключ получен');
        setRoomChain((prev) =>
          prev.map((r) =>
            r.roomNumber === roomNumber ? { ...r, keyCollected: true } : r,
          ),
        );
        unregisterInteractable(keyId);
      },
    });
    return () => unregisterInteractable(keyId);
  }, [lockType, roomNumber, room.keyCollected]);

  const handleUnlock = () => {
    setRoomChain((prev) =>
      prev.map((r) =>
        r.roomNumber === roomNumber ? { ...r, exitUnlocked: true } : r,
      ),
    );
  };

  const isDark = template.ambientType === 'dark';
  const floorColor = isDark ? '#111110' : '#5a5450';
  const wallColor = isDark ? '#0e0e0c' : '#4a4845';
  const ceilColor = isDark ? '#090908' : '#3a3835';

  const hw = size.x / 2;
  const hd = size.z / 2;
  const open = wallOpenings(template);

  const exitLocal: [number, number, number] = [
    template.exitOffset.x,
    0,
    template.exitOffset.z,
  ];
  const exitDoorRot = doorRotY(template.exitOffset, hw, hd);

  return (
    <group ref={groupRef} position={[wp.x, 0, wp.z]} rotation={[0, rotY, 0]}>
      {/* Пол */}
      <mesh position={[0, 0, 0]} receiveShadow userData={{ collidable: true }}>
        <boxGeometry args={[size.x, WALL_T, size.z]} />
        <meshStandardMaterial color={floorColor} roughness={0.95} />
      </mesh>

      {/* Потолок */}
      <mesh
        position={[0, size.y, 0]}
        receiveShadow
        userData={{ collidable: true }}
      >
        <boxGeometry args={[size.x, WALL_T, size.z]} />
        <meshStandardMaterial color={ceilColor} roughness={0.95} />
      </mesh>

      {/* Север -Z */}
      <WallSeg
        wallLen={size.x}
        roomH={size.y}
        color={wallColor}
        position={[0, size.y / 2, -hd]}
        hasOpening={open.N}
      />

      {/* Юг +Z */}
      <WallSeg
        wallLen={size.x}
        roomH={size.y}
        color={wallColor}
        position={[0, size.y / 2, hd]}
        hasOpening={open.S}
      />

      {/* Восток +X — стена идёт вдоль Z, поворачиваем сегмент на 90° */}
      <WallSeg
        wallLen={size.z}
        roomH={size.y}
        color={wallColor}
        position={[hw, size.y / 2, 0]}
        rotY={Math.PI / 2}
        hasOpening={open.E}
      />

      {/* Запад -X */}
      <WallSeg
        wallLen={size.z}
        roomH={size.y}
        color={wallColor}
        position={[-hw, size.y / 2, 0]}
        rotY={Math.PI / 2}
        hasOpening={open.W}
      />

      {/* Освещение */}
      {template.lightSetup.map((cfg, i) => (
        <RoomLight key={i} cfg={cfg} />
      ))}

      {/* Рычаг */}
      {lockType === 'lever' && (
        <group position={[hw - 0.5, 0, 0]}>
          <mesh position={[0, 0.4, 0]} userData={{ collidable: true }}>
            <boxGeometry args={[0.3, 0.8, 0.2]} />
            <meshStandardMaterial color="#3a3030" roughness={0.9} />
          </mesh>
          <mesh
            ref={leverMeshRef}
            position={[0, 0.9, 0.12]}
            rotation={[exitUnlocked ? -0.8 : 0.5, 0, 0]}
            userData={{ nonCollidable: true }}
          >
            <cylinderGeometry args={[0.04, 0.04, 0.5, 8]} />
            <meshStandardMaterial
              color="#cc6020"
              metalness={0.6}
              roughness={0.3}
            />
          </mesh>
        </group>
      )}

      {/* Ключ — исчезает навсегда когда keyCollected=true, независимо от hasKey */}
      {lockType === 'key' && !room.keyCollected && (
        <mesh
          ref={keyMeshRef}
          position={[0, 0.3, hd - 1.5]}
          userData={{ nonCollidable: true }}
        >
          <torusGeometry args={[0.12, 0.04, 8, 16]} />
          <meshStandardMaterial
            color="#f0c020"
            emissive="#805000"
            metalness={0.9}
            roughness={0.1}
          />
        </mesh>
      )}

      {/* Дверь выхода */}
      <DoorMesh
        position={exitLocal}
        rotationY={exitDoorRot}
        lockType={lockType}
        exitUnlocked={exitUnlocked}
        roomNumber={roomNumber}
        onUnlock={handleUnlock}
      />
    </group>
  );
}
