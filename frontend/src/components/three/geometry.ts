import { BoxGeometry, Vector3 } from "three";

// Keep a grid across the entire face. A bevel-only mesh has no interior
// vertices to displace when a finger warms the center of the ice.
export function iceGeometry(quality: number) {
  const segments = [20, 32, 48, 64][quality];
  const mesh = new BoxGeometry(2, 2, 2, segments, segments, segments);
  const { position, normal } = mesh.attributes;
  const point = new Vector3(),
    core = new Vector3();
  const radius = 0.115;
  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(position, i);
    core.copy(point).clampScalar(radius - 1, 1 - radius);
    point.sub(core).normalize();
    normal.setXYZ(i, point.x, point.y, point.z);
    point.multiplyScalar(radius).add(core);
    position.setXYZ(i, point.x, point.y, point.z);
  }
  return mesh;
}
