import * as THREE from "three";

// ============================================================================
// GÉNÉRATEURS DE TEXTURES PROCÉDURALES (CanvasTexture & Rampe Toon)
// ============================================================================

export function createToonGradientMap(): THREE.DataTexture {
  const colors = new Uint8Array([
    158, 168, 186, 255,
    205, 212, 224, 255,
    238, 241, 246, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(colors, 4, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

export function createBannerTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d")!;

  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0, "#CBD8E6");
  grad.addColorStop(0.5, "#DCE6F0");
  grad.addColorStop(1, "#C5D4E3");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = "rgba(51, 65, 85, 0.25)";
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);

  ctx.fillStyle = "#1E293B";
  ctx.font = "bold 124px serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const chars = ["海", "之", "家"];
  chars.forEach((ch, idx) => {
    ctx.fillText(ch, canvas.width / 2, 195 + idx * 205);
  });

  ctx.fillStyle = "#DC2626";
  ctx.strokeStyle = "#DC2626";
  ctx.lineWidth = 18;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const arrowY = 855;
  ctx.beginPath();
  ctx.moveTo(192, arrowY);
  ctx.lineTo(68, arrowY);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(114, arrowY - 42);
  ctx.lineTo(64, arrowY);
  ctx.lineTo(114, arrowY + 42);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createParkingSignTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#15803D";
  ctx.beginPath();
  ctx.roundRect(8, 8, 240, 240, 28);
  ctx.fill();

  ctx.strokeStyle = "#FFFFFF";
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.roundRect(18, 18, 220, 220, 20);
  ctx.stroke();

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "bold 96px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  // Position du "P" (148 si flèche à gauche, ~104 si flèche à droite, 128 si centré)
  ctx.fillText("P", 148, 88);

  // Position et orientation de la flèche (modifiable librement)
  const arrowX = 72; // 0 = gauche, 256 = droite
  const arrowY = 92; // 0 = haut, 256 = bas
  const arrowAngle = (-3 * Math.PI); // 0 = →, Math.PI = ←, -Math.PI/2 = ↑, Math.PI/2 = ↓

  ctx.save();
  ctx.translate(arrowX, arrowY);
  ctx.rotate(arrowAngle);
  ctx.strokeStyle = "#FFFFFF";
  ctx.lineWidth = 12;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(-24, 0);
  ctx.lineTo(24, 0);
  ctx.moveTo(6, -16);
  ctx.lineTo(24, 0);
  ctx.lineTo(6, 16);
  ctx.stroke();
  ctx.restore();

  // Position du "50m" (128 centré, ou ~154 si la flèche est placée à sa gauche)
  ctx.font = "bold 52px sans-serif";
  ctx.fillText("50m", 128, 182);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSafetySignTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 384;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#F8FAFC";
  ctx.fillRect(0, 0, 256, 384);

  ctx.fillStyle = "#FACC15";
  ctx.fillRect(12, 12, 232, 48);
  ctx.fillStyle = "#0F172A";
  for (let x = -20; x < 260; x += 36) {
    ctx.beginPath();
    ctx.moveTo(x, 60);
    ctx.lineTo(x + 18, 60);
    ctx.lineTo(x + 34, 12);
    ctx.lineTo(x + 16, 12);
    ctx.closePath();
    ctx.fill();
  }

  ctx.strokeStyle = "#334155";
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 240, 368);

  ctx.strokeStyle = "#DC2626";
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(128, 165, 58, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(86, 123);
  ctx.lineTo(170, 207);
  ctx.stroke();

  ctx.fillStyle = "#0F172A";
  ctx.font = "bold 30px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("踏切注意", 128, 272);

  ctx.fillStyle = "#DC2626";
  ctx.font = "bold 22px sans-serif";
  ctx.fillText("線路内立入禁止", 128, 318);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createTrainFrontTexture(night = false): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#FEF9C3";
  ctx.fillRect(0, 0, 512, 245);

  ctx.fillStyle = "#15803D";
  ctx.fillRect(0, 245, 512, 267);

  ctx.fillStyle = "#1E293B";
  ctx.fillRect(150, 26, 212, 42);
  ctx.fillStyle = night ? "#FEF08A" : "#F8FAFC";
  ctx.font = "bold 24px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("鎌 倉  KAMAKURA", 256, 47);

  const glassGrad = ctx.createLinearGradient(0, 82, 0, 225);
  if (night) {
    glassGrad.addColorStop(0, "#F59E0B");
    glassGrad.addColorStop(0.5, "#FDE047");
    glassGrad.addColorStop(1, "#FEF9C3");
  } else {
    glassGrad.addColorStop(0, "#0284C7");
    glassGrad.addColorStop(0.55, "#7DD3FC");
    glassGrad.addColorStop(1, "#E0F2FE");
  }
  ctx.fillStyle = glassGrad;

  ctx.beginPath();
  ctx.roundRect(44, 84, 202, 138, 16);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(266, 84, 202, 138, 16);
  ctx.fill();

  if (night) {
    // Silhouette du poste de conduite et montant central
    ctx.fillStyle = "rgba(30, 41, 59, 0.35)";
    ctx.fillRect(62, 175, 165, 45);
    ctx.fillRect(284, 185, 165, 35);
  } else {
    ctx.fillStyle = "rgba(255, 255, 255, 0.36)";
    ctx.beginPath();
    ctx.moveTo(75, 84);
    ctx.lineTo(125, 84);
    ctx.lineTo(85, 222);
    ctx.lineTo(48, 222);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(298, 84);
    ctx.lineTo(348, 84);
    ctx.lineTo(308, 222);
    ctx.lineTo(270, 222);
    ctx.closePath();
    ctx.fill();
  }

  ctx.strokeStyle = "#84CC16";
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(16, 252);
  ctx.lineTo(190, 252);
  ctx.lineTo(256, 294);
  ctx.lineTo(322, 252);
  ctx.lineTo(496, 252);
  ctx.stroke();

  ctx.fillStyle = "#FEF9C3";
  ctx.font = "bold 36px monospace";
  ctx.fillText("502", 112, 316);

  // Alignés sur z = ±0.78 (largeur caisse 2.42 -> 256 ± 165 = 91 et 421)
  ctx.fillStyle = night ? "#FEF9C3" : "#FDE047";
  ctx.beginPath();
  ctx.arc(91, 385, 16, 0, Math.PI * 2);
  ctx.arc(421, 385, 16, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#1E293B";
  ctx.fillRect(0, 456, 512, 56);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createTrainSideTexture(night = false): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#FEF9C3";
  ctx.fillRect(0, 0, 1024, 126);

  ctx.fillStyle = "#15803D";
  ctx.fillRect(0, 126, 1024, 130);

  ctx.fillStyle = "#84CC16";
  ctx.fillRect(0, 123, 1024, 7);

  const windowGrad = ctx.createLinearGradient(0, 24, 0, 114);
  if (night) {
    windowGrad.addColorStop(0, "#F59E0B");
    windowGrad.addColorStop(0.55, "#FDE047");
    windowGrad.addColorStop(1, "#FEF9C3");
  } else {
    windowGrad.addColorStop(0, "#0369A1");
    windowGrad.addColorStop(0.6, "#7DD3FC");
    windowGrad.addColorStop(1, "#BAE6FD");
  }

  const slots = [44, 152, 260, 410, 518, 626, 776, 884];
  slots.forEach((x, idx) => {
    ctx.fillStyle = windowGrad;
    ctx.beginPath();
    ctx.roundRect(x, 26, 88, 86, 10);
    ctx.fill();

    if (night && (idx === 1 || idx === 4 || idx === 6)) {
      // Légère silhouette de passager assis dans la lumière chaude
      ctx.fillStyle = "rgba(120, 53, 15, 0.28)";
      ctx.beginPath();
      ctx.arc(x + 44, 68, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(x + 28, 82, 32, 30);
    }

    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 4;
    ctx.stroke();
  });

  [355, 720].forEach((doorX) => {
    ctx.fillStyle = "#166534";
    ctx.fillRect(doorX, 18, 42, 224);
    ctx.strokeStyle = "#FEF9C3";
    ctx.lineWidth = 3;
    ctx.strokeRect(doorX, 18, 42, 224);

    ctx.fillStyle = windowGrad;
    ctx.fillRect(doorX + 8, 30, 26, 76);
  });

  ctx.fillStyle = "#FEF9C3";
  ctx.font = "bold 28px monospace";
  ctx.textAlign = "center";
  ctx.fillText("502", 560, 185);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Masque d'émission nocturne uniquement sur les fenêtres passagers & cabine
 */
export function createTrainSideEmissiveMap(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, 1024, 256);

  ctx.fillStyle = "#FDE047";
  const slots = [44, 152, 260, 410, 518, 626, 776, 884];
  slots.forEach((x) => {
    ctx.beginPath();
    ctx.roundRect(x, 26, 88, 86, 10);
    ctx.fill();
  });

  [355, 720].forEach((doorX) => {
    ctx.fillRect(doorX + 8, 30, 26, 76);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createTrainFrontEmissiveMap(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, 512, 512);

  // Girouette de destination éclairée
  ctx.fillStyle = "#FDE68A";
  ctx.fillRect(156, 30, 200, 34);

  // Pare-brise cabine éclairé
  ctx.fillStyle = "#FDE047";
  ctx.beginPath();
  ctx.roundRect(44, 84, 202, 138, 16);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(266, 84, 202, 138, 16);
  ctx.fill();

  // Phares avant alignés avec les optiques 3D (z = ±0.78 -> x = 91 et 421)
  ctx.fillStyle = "#FEF9C3";
  ctx.beginPath();
  ctx.arc(91, 385, 18, 0, Math.PI * 2);
  ctx.arc(421, 385, 18, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createStoneWallTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#948F84";
  ctx.fillRect(0, 0, 512, 512);

  const palette = ["#C8BFA8", "#B7AE99", "#D6CEBA", "#A59E8E", "#BFB59E"];
  const rows = 8;
  const rowH = 512 / rows;

  for (let r = 0; r < rows; r++) {
    let x = (r % 2) * -32;
    let c = 0;
    while (x < 512) {
      const w = 68 + ((r * 17 + c * 31) % 44);
      ctx.fillStyle = palette[(r * 3 + c * 7) % palette.length];
      ctx.beginPath();
      ctx.roundRect(x + 3, r * rowH + 3, w - 6, rowH - 6, 8);
      ctx.fill();
      x += w;
      c++;
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2);
  return tex;
}

export function createRadialGlowTexture(
  innerHex: string,
  outerRgba: string
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;

  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  grad.addColorStop(0, innerHex);
  grad.addColorStop(0.35, innerHex);
  grad.addColorStop(1, outerRgba);

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Sphère de halo 3D volumétrique sans bord dur (shader Fresnel)
 */
export function create3DGlowSphere(
  radius: number,
  colorHex: string,
  disposables: {
    geometries: THREE.BufferGeometry[];
    materials: THREE.Material[];
  }
): { mesh: THREE.Mesh; material: THREE.ShaderMaterial } {
  const geometry = new THREE.SphereGeometry(radius, 24, 24);
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: 0.0 },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        float ndotv = max(dot(normalize(vNormal), normalize(vViewDir)), 0.0);
        float glow = pow(ndotv, 3.4);
        gl_FragColor = vec4(uColor, glow * uOpacity);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  disposables.geometries.push(geometry);
  disposables.materials.push(material);

  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = false;
  mesh.receiveShadow = false;

  return { mesh, material };
}
