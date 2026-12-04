/**
 * Distinct procedural 3D animations for all 17 emote pose types on the Chick model.
 * Keeps Chick.js slim and makes emote behavior directly unit-testable.
 */
export function applyEmotePose(pose, p, t) {
  const { bodyPivot, headGroup, leftWing, rightWing, leftLeg, rightLeg } = t;
  const sin = Math.sin;
  const cos = Math.cos;
  const PI = Math.PI;
  const bell = sin(p * PI);

  // Reset neutral base before applying pose
  bodyPivot.position.set(0, 0, 0);
  bodyPivot.rotation.set(0, 0, 0);
  bodyPivot.scale.set(1, 1, 1);
  headGroup.rotation.set(0, 0, 0);
  leftWing.rotation.set(0, 0, 0.25);
  rightWing.rotation.set(0, 0, -0.25);
  leftLeg.rotation.set(0, 0, 0);
  rightLeg.rotation.set(0, 0, 0);

  switch (pose) {
    case 'wave': {
      bodyPivot.rotation.z = -0.14 * bell;
      headGroup.rotation.z = 0.2 * bell;
      headGroup.rotation.y = sin(p * PI * 2) * 0.25;
      rightWing.rotation.z = 1.25 + sin(p * PI * 8) * 0.45;
      leftWing.rotation.z = 0.2;
      bodyPivot.position.y = Math.abs(sin(p * PI * 2)) * 0.08;
      break;
    }
    case 'flap': {
      const f = sin(p * PI * 10);
      bodyPivot.position.y = Math.abs(sin(p * PI * 4)) * 0.32;
      bodyPivot.scale.set(1 + f * 0.06, 1 - f * 0.06, 1);
      leftWing.rotation.z = -0.6 + f * 0.85;
      rightWing.rotation.z = 0.6 - f * 0.85;
      headGroup.rotation.z = sin(p * PI * 4) * 0.22;
      break;
    }
    case 'flex': {
      bodyPivot.scale.set(1 + 0.22 * bell, 1 + 0.14 * bell, 1 + 0.22 * bell);
      bodyPivot.position.y = 0.1 * bell;
      leftWing.rotation.z = -1.15 * bell;
      rightWing.rotation.z = 1.15 * bell;
      headGroup.rotation.x = -0.2 * bell;
      headGroup.rotation.y = sin(p * PI * 2) * 0.35;
      break;
    }
    case 'bounce': {
      const h = Math.abs(sin(p * PI * 5));
      bodyPivot.position.y = h * 0.48;
      bodyPivot.scale.set(1.12 - h * 0.18, 0.86 + h * 0.24, 1.12 - h * 0.18);
      headGroup.rotation.z = sin(p * PI * 10) * 0.26;
      leftWing.rotation.z = -0.45 * h;
      rightWing.rotation.z = 0.45 * h;
      break;
    }
    case 'sob': {
      bodyPivot.position.y = -0.1 * bell;
      bodyPivot.rotation.x = 0.35 * bell;
      bodyPivot.rotation.z = sin(p * PI * 14) * 0.14 * bell;
      headGroup.rotation.x = 0.45 * bell;
      leftWing.rotation.z = 0.75 * bell;
      rightWing.rotation.z = -0.75 * bell;
      break;
    }
    case 'sleep': {
      bodyPivot.position.y = -0.18 * bell;
      bodyPivot.scale.set(
        1.08 + sin(p * PI * 4) * 0.06,
        0.78 - sin(p * PI * 4) * 0.05,
        1.08 + sin(p * PI * 4) * 0.06
      );
      headGroup.rotation.x = 0.42 * bell;
      headGroup.rotation.z = 0.48 * bell;
      leftWing.rotation.z = 0.55 * bell;
      rightWing.rotation.z = -0.55 * bell;
      break;
    }
    case 'hop': {
      const hop = Math.abs(sin(p * PI * 3));
      bodyPivot.position.y = hop * 0.85;
      bodyPivot.rotation.z = sin(p * PI * 3) * 0.18;
      leftWing.rotation.z = -0.95 * hop;
      rightWing.rotation.z = 0.95 * hop;
      leftLeg.rotation.x = 0.65 * hop;
      rightLeg.rotation.x = -0.65 * hop;
      break;
    }
    case 'spin': {
      bodyPivot.position.y = bell * 0.55;
      bodyPivot.rotation.y = p * PI * 4;
      leftWing.rotation.z = -0.85;
      rightWing.rotation.z = 0.85;
      break;
    }
    case 'peck': {
      const dip = Math.max(0, sin(p * PI * 6));
      bodyPivot.rotation.x = 0.72 * dip;
      bodyPivot.position.y = -0.06 * dip;
      headGroup.rotation.x = 0.45 * dip;
      leftWing.rotation.z = -0.35 * dip;
      rightWing.rotation.z = 0.35 * dip;
      break;
    }
    case 'bow': {
      bodyPivot.rotation.x = 0.82 * bell;
      bodyPivot.position.y = -0.12 * bell;
      headGroup.rotation.x = 0.3 * bell;
      leftWing.rotation.z = -0.75 * bell;
      rightWing.rotation.z = 0.75 * bell;
      break;
    }
    case 'inflate': {
      const puff = p < 0.72 ? sin((p / 0.72) * (PI / 2)) : cos(((p - 0.72) / 0.28) * (PI / 2));
      const s = 1 + 0.48 * Math.max(0, puff);
      bodyPivot.scale.set(s, s * 0.94, s);
      bodyPivot.position.y = 0.2 * Math.max(0, puff);
      bodyPivot.rotation.z = p >= 0.72 ? sin(p * PI * 24) * 0.22 : 0;
      leftWing.rotation.z = -0.5 * puff;
      rightWing.rotation.z = 0.5 * puff;
      break;
    }
    case 'moonwalk': {
      const glide = sin(p * PI * 2);
      bodyPivot.position.z = glide * 0.55;
      bodyPivot.rotation.x = -0.22 * bell;
      headGroup.rotation.y = sin(p * PI * 4) * 0.2;
      const step = sin(p * PI * 8);
      leftLeg.rotation.x = step * 0.95;
      rightLeg.rotation.x = -step * 0.95;
      leftWing.rotation.z = 0.45 + step * 0.2;
      rightWing.rotation.z = -0.45 + step * 0.2;
      break;
    }
    case 'backflip': {
      bodyPivot.position.y = bell * 1.45;
      bodyPivot.rotation.x = -p * PI * 2;
      bodyPivot.scale.set(0.92, 1.08, 0.92);
      leftWing.rotation.z = -0.6;
      rightWing.rotation.z = 0.6;
      leftLeg.rotation.x = 0.75 * bell;
      rightLeg.rotation.x = 0.75 * bell;
      break;
    }
    case 'yoga': {
      bodyPivot.position.y = 0.42 * bell + sin(p * PI * 4) * 0.06;
      bodyPivot.rotation.z = sin(p * PI * 2) * 0.14;
      leftWing.rotation.z = -0.95 * bell;
      rightWing.rotation.z = 0.95 * bell;
      rightLeg.rotation.x = -0.85 * bell;
      headGroup.rotation.y = sin(p * PI * 2) * 0.15;
      break;
    }
    case 'sneeze': {
      if (p < 0.55) {
        const k = p / 0.55;
        bodyPivot.rotation.x = -0.35 * k;
        bodyPivot.scale.set(1 + 0.15 * k, 1 + 0.15 * k, 1 + 0.15 * k);
        headGroup.rotation.x = -0.35 * k;
      } else {
        const k = Math.max(0, 1 - (p - 0.55) / 0.45);
        bodyPivot.rotation.x = 0.68 * k;
        bodyPivot.position.z = -0.28 * k;
        bodyPivot.position.y = 0.22 * k;
        leftWing.rotation.z = -1.1 * k;
        rightWing.rotation.z = 1.1 * k;
      }
      break;
    }
    case 'karate': {
      bodyPivot.rotation.y = 0.65 * bell;
      bodyPivot.rotation.z = -0.28 * bell;
      bodyPivot.position.y = 0.32 * bell;
      rightLeg.rotation.x = -1.25 * bell;
      leftWing.rotation.z = -1.1 * bell;
      rightWing.rotation.z = 0.95 * bell;
      break;
    }
    case 'windmill': {
      bodyPivot.rotation.z = sin(p * PI * 4) * 0.42;
      bodyPivot.position.y = Math.abs(sin(p * PI * 4)) * 0.28;
      leftWing.rotation.z = p * PI * 8;
      rightWing.rotation.z = -p * PI * 8;
      headGroup.rotation.y = sin(p * PI * 4) * 0.45;
      break;
    }
    default: {
      bodyPivot.position.y = bell * 0.5;
      bodyPivot.rotation.y = p * PI * 2;
      break;
    }
  }
}
