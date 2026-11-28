import * as THREE from "three";



export interface SceneTextures {

roofTileMap: THREE.CanvasTexture;

roofTileBump: THREE.CanvasTexture;

plasterBump: THREE.CanvasTexture;

woodGrainBump: THREE.CanvasTexture;

barkGrainBump: THREE.CanvasTexture;

moonMap: THREE.CanvasTexture;

glowSpriteMap: THREE.CanvasTexture;

cloudSpriteMap: THREE.CanvasTexture;

petalSpriteMap: THREE.CanvasTexture;

fujiMap: THREE.CanvasTexture;

fujiBump: THREE.CanvasTexture;

valleyCityMap: THREE.CanvasTexture;

}



function createCanvas(width: number, height: number): HTMLCanvasElement {

const canvas = document.createElement("canvas");

canvas.width = width;

canvas.height = height;

return canvas;

}



/**

Génère les textures procédurales haute résolution pour l'architecture de la pagode,
les cerisiers sakura, le Mont Fuji, la vallée de Fujiyoshida, les nuages et la Lune.
*/

export function createSceneTextures(): SceneTextures {

// 1. Tuiles d'ardoise bleu-gris sombre (albedo + bump)

const tileAlbedoCanvas = createCanvas(256, 256);

const tileCtx = tileAlbedoCanvas.getContext("2d")!;

tileCtx.fillStyle = "#293342";

tileCtx.fillRect(0, 0, 256, 256);



const tileBumpCanvas = createCanvas(256, 256);

const bumpCtx = tileBumpCanvas.getContext("2d")!;

bumpCtx.fillStyle = "#606060";

bumpCtx.fillRect(0, 0, 256, 256);



const cols = 16;

const rows = 12;

const colW = 256 / cols;

const rowH = 256 / rows;



for (let r = 0; r < rows; r++) {

const y = r * rowH;

const rowGrad = tileCtx.createLinearGradient(0, y, 0, y + rowH);

rowGrad.addColorStop(0, "rgba(15, 21, 30, 0.55)");

rowGrad.addColorStop(0.22, "rgba(48, 60, 78, 0.15)");

rowGrad.addColorStop(0.85, "rgba(56, 70, 90, 0.22)");

rowGrad.addColorStop(1, "rgba(12, 16, 24, 0.65)");

tileCtx.fillStyle = rowGrad;

tileCtx.fillRect(0, y, 256, rowH);



const bumpRowGrad = bumpCtx.createLinearGradient(0, y, 0, y + rowH);

bumpRowGrad.addColorStop(0, "#252525");

bumpRowGrad.addColorStop(0.25, "#9a9a9a");

bumpRowGrad.addColorStop(0.9, "#d8d8d8");

bumpRowGrad.addColorStop(1, "#1e1e1e");

bumpCtx.fillStyle = bumpRowGrad;

bumpCtx.fillRect(0, y, 256, rowH);



for (let c = 0; c < cols; c++) {

const x = c * colW;

tileCtx.fillStyle = "rgba(18, 24, 34, 0.52)";

tileCtx.fillRect(x, y, 2.2, rowH);

tileCtx.fillStyle = "rgba(88, 105, 130, 0.25)";

tileCtx.fillRect(x + 2.2, y, 1.5, rowH);



bumpCtx.fillStyle = "#ffffff";

bumpCtx.fillRect(x + 0.5, y, 2.4, rowH);

}

}



const roofTileMap = new THREE.CanvasTexture(tileAlbedoCanvas);

roofTileMap.wrapS = THREE.RepeatWrapping;

roofTileMap.wrapT = THREE.RepeatWrapping;

roofTileMap.repeat.set(3, 3);

roofTileMap.colorSpace = THREE.SRGBColorSpace;



const roofTileBump = new THREE.CanvasTexture(tileBumpCanvas);

roofTileBump.wrapS = THREE.RepeatWrapping;

roofTileBump.wrapT = THREE.RepeatWrapping;

roofTileBump.repeat.set(3, 3);



// 2. Micro-grain d'enduit blanc traditionnel (Shikkui)

const plasterCanvas = createCanvas(128, 128);

const pCtx = plasterCanvas.getContext("2d")!;

const pImg = pCtx.createImageData(128, 128);

for (let i = 0; i < pImg.data.length; i += 4) {

const v = 122 + Math.floor(Math.random() * 18);

pImg.data[i] = v;

pImg.data[i + 1] = v;

pImg.data[i + 2] = v;

pImg.data[i + 3] = 255;

}

pCtx.putImageData(pImg, 0, 0);



const plasterBump = new THREE.CanvasTexture(plasterCanvas);

plasterBump.wrapS = THREE.RepeatWrapping;

plasterBump.wrapT = THREE.RepeatWrapping;

plasterBump.repeat.set(4, 4);



// 3. Grain fin du bois laqué vermillon

const woodCanvas = createCanvas(128, 128);

const wCtx = woodCanvas.getContext("2d")!;

wCtx.fillStyle = "#808080";

wCtx.fillRect(0, 0, 128, 128);

for (let x = 0; x < 128; x += 2) {

const shade =

115 + Math.floor(Math.sin(x * 0.45) * 14 + Math.random() * 10);

wCtx.fillStyle = `rgb(${shade},${shade},${shade})`;

wCtx.fillRect(x, 0, 1.5, 128);

}

const woodGrainBump = new THREE.CanvasTexture(woodCanvas);

woodGrainBump.wrapS = THREE.RepeatWrapping;

woodGrainBump.wrapT = THREE.RepeatWrapping;

woodGrainBump.repeat.set(2, 2);



// 3b. Écorce organique douce des cerisiers Sakura

const barkCanvas = createCanvas(128, 128);

const bCtx = barkCanvas.getContext("2d")!;

bCtx.fillStyle = "#7e7e7e";

bCtx.fillRect(0, 0, 128, 128);

for (let y = 0; y < 128; y += 4) {

const len = 18 + ((y * 19) % 46);

const xStart = (y * 37) % 128;

bCtx.fillStyle = y % 8 === 0 ? "rgba(62,62,62,0.55)" : "rgba(165,165,165,0.45)";

bCtx.fillRect(xStart, y, len, 1.6);

}

const barkGrainBump = new THREE.CanvasTexture(barkCanvas);

barkGrainBump.wrapS = THREE.RepeatWrapping;

barkGrainBump.wrapT = THREE.RepeatWrapping;

barkGrainBump.repeat.set(2, 3);



// 4. Texture lunaire détaillée

const moonCanvas = createCanvas(256, 256);

const mCtx = moonCanvas.getContext("2d")!;

const moonGrad = mCtx.createRadialGradient(112, 108, 12, 128, 128, 126);

moonGrad.addColorStop(0, "#FFFDF7");

moonGrad.addColorStop(0.72, "#F3F0E8");

moonGrad.addColorStop(0.95, "#DFDBD0");

moonGrad.addColorStop(1, "#C0BDB2");

mCtx.fillStyle = moonGrad;

mCtx.fillRect(0, 0, 256, 256);



const maria = [

{ x: 96, y: 92, r: 34, a: 0.14 },

{ x: 138, y: 84, r: 26, a: 0.12 },

{ x: 112, y: 134, r: 40, a: 0.11 },

{ x: 158, y: 126, r: 24, a: 0.13 },

{ x: 82, y: 122, r: 20, a: 0.1 },

];

for (const m of maria) {

const g = mCtx.createRadialGradient(m.x, m.y, 2, m.x, m.y, m.r);

g.addColorStop(0, `rgba(110, 118, 134, ${m.a})`);

g.addColorStop(1, "rgba(110, 118, 134, 0)");

mCtx.fillStyle = g;

mCtx.beginPath();

mCtx.arc(m.x, m.y, m.r, 0, Math.PI * 2);

mCtx.fill();

}

const moonMap = new THREE.CanvasTexture(moonCanvas);

moonMap.colorSpace = THREE.SRGBColorSpace;



// 5. Sprite radial doux pour halo lunaire & lanternes des toits

const spriteCanvas = createCanvas(128, 128);

const sCtx = spriteCanvas.getContext("2d")!;

const sGrad = sCtx.createRadialGradient(64, 64, 0, 64, 64, 64);

sGrad.addColorStop(0, "rgba(255, 255, 255, 1)");

sGrad.addColorStop(0.24, "rgba(255, 244, 214, 0.62)");

sGrad.addColorStop(0.6, "rgba(220, 232, 255, 0.18)");

sGrad.addColorStop(1, "rgba(220, 232, 255, 0)");

sCtx.fillStyle = sGrad;

sCtx.fillRect(0, 0, 128, 128);



const glowSpriteMap = new THREE.CanvasTexture(spriteCanvas);

glowSpriteMap.colorSpace = THREE.SRGBColorSpace;



// 6. Texture de nuage vaporeux naturel

const cloudCanvas = createCanvas(256, 128);

const cCtx = cloudCanvas.getContext("2d")!;

cCtx.clearRect(0, 0, 256, 128);



const lobes = [

{ x: 128, y: 68, rx: 78, ry: 32, a: 0.55 },

{ x: 84, y: 74, rx: 56, ry: 24, a: 0.45 },

{ x: 174, y: 74, rx: 58, ry: 24, a: 0.45 },

{ x: 112, y: 54, rx: 46, ry: 24, a: 0.42 },

{ x: 148, y: 56, rx: 44, ry: 22, a: 0.4 },

{ x: 48, y: 80, rx: 38, ry: 16, a: 0.28 },

{ x: 210, y: 80, rx: 38, ry: 16, a: 0.28 },

];

for (const l of lobes) {

cCtx.save();

cCtx.translate(l.x, l.y);

cCtx.scale(l.rx, l.ry);

const g = cCtx.createRadialGradient(0, 0, 0.05, 0, 0, 1);

g.addColorStop(0, `rgba(255, 255, 255, ${l.a})`);

g.addColorStop(0.55, `rgba(248, 250, 255, ${l.a * 0.5})`);

g.addColorStop(1, "rgba(245, 248, 255, 0)");

cCtx.fillStyle = g;

cCtx.beginPath();

cCtx.arc(0, 0, 1, 0, Math.PI * 2);

cCtx.fill();

cCtx.restore();

}

const cloudSpriteMap = new THREE.CanvasTexture(cloudCanvas);

cloudSpriteMap.colorSpace = THREE.SRGBColorSpace;



// 7. Texture d'un pétale de sakura délicat avec échancrure

const petalCanvas = createCanvas(64, 64);

const ptCtx = petalCanvas.getContext("2d")!;

ptCtx.clearRect(0, 0, 64, 64);

const ptGrad = ptCtx.createRadialGradient(32, 38, 2, 32, 32, 26);

ptGrad.addColorStop(0, "#FFF7FA");

ptGrad.addColorStop(0.65, "#FAD3E2");

ptGrad.addColorStop(1, "#F2AEC7");

ptCtx.fillStyle = ptGrad;

ptCtx.beginPath();

ptCtx.moveTo(32, 54);

ptCtx.bezierCurveTo(12, 44, 12, 18, 27, 12);

ptCtx.lineTo(32, 18);

ptCtx.lineTo(37, 12);

ptCtx.bezierCurveTo(52, 18, 52, 44, 32, 54);

ptCtx.closePath();

ptCtx.fill();



const petalSpriteMap = new THREE.CanvasTexture(petalCanvas);

petalSpriteMap.colorSpace = THREE.SRGBColorSpace;



// 8. Textures haute définition 1024x1024 du Mont Fuji (Albedo + Bump radial)

const fujiW = 1024;

const fujiH = 1024;

const fujiAlbedoCanvas = createCanvas(fujiW, fujiH);

const fCtx = fujiAlbedoCanvas.getContext("2d")!;

const fImg = fCtx.createImageData(fujiW, fujiH);



const fujiBumpCanvas = createCanvas(fujiW, fujiH);

const fbCtx = fujiBumpCanvas.getContext("2d")!;

const fbImg = fbCtx.createImageData(fujiW, fujiH);



for (let py = 0; py < fujiH; py++) {

const t = 1 - py / (fujiH - 1);



for (let px = 0; px < fujiW; px++) {

const u = px / fujiW;

const theta = u * Math.PI * 2;



const ridgeMajor =

Math.sin(theta * 14 + t * 1.4) * 0.42 +

Math.cos(theta * 23 - t * 2.2) * 0.28;

const ridgeMedium =

Math.sin(theta * 41 + t * 3.5) * 0.18 +

Math.cos(theta * 67 - t * 4.8) * 0.12;

const ridgeFine =

Math.sin(theta * 113 + t * 9.0) * 0.06 +

Math.cos(theta * 179 - t * 11.0) * 0.04;



const relief = ridgeMajor + ridgeMedium + ridgeFine;



const bumpVal = THREE.MathUtils.clamp(

128 + relief * 110 * Math.sin(t * Math.PI),

0,

255

);



const gullySnowExtension = -relief * 0.115;

const macroWave =

Math.sin(theta * 5 + 0.6) * 0.028 + Math.cos(theta * 9 - 0.4) * 0.018;

const snowThreshold = 0.56 + gullySnowExtension + macroWave;



const snowFactor = THREE.MathUtils.smoothstep(

t,

snowThreshold - 0.025,

snowThreshold + 0.022

);



const forestFoot = THREE.MathUtils.smoothstep(t, 0.28, 0.0);

const rockShade = 0.85 + relief * 0.28;



let rRock = (38 + t * 24) * rockShade;

let gRock = (50 + t * 26) * rockShade;

let bRock = (70 + t * 32) * rockShade;



rRock = THREE.MathUtils.lerp(rRock, 34, forestFoot * 0.65);

gRock = THREE.MathUtils.lerp(gRock, 54, forestFoot * 0.65);

bRock = THREE.MathUtils.lerp(bRock, 52, forestFoot * 0.65);



const snowShadow = THREE.MathUtils.clamp(-relief * 0.16, 0, 0.14);

const rSnow = 247 - snowShadow * 45;

const gSnow = 250 - snowShadow * 32;

const bSnow = 255 - snowShadow * 12;



const idx = (py * fujiW + px) * 4;

fImg.data[idx] = THREE.MathUtils.clamp(

THREE.MathUtils.lerp(rRock, rSnow, snowFactor),

0,

255

);

fImg.data[idx + 1] = THREE.MathUtils.clamp(

THREE.MathUtils.lerp(gRock, gSnow, snowFactor),

0,

255

);

fImg.data[idx + 2] = THREE.MathUtils.clamp(

THREE.MathUtils.lerp(bRock, bSnow, snowFactor),

0,

255

);

fImg.data[idx + 3] = 255;



fbImg.data[idx] = bumpVal;

fbImg.data[idx + 1] = bumpVal;

fbImg.data[idx + 2] = bumpVal;

fbImg.data[idx + 3] = 255;

}

}



fCtx.putImageData(fImg, 0, 0);

fbCtx.putImageData(fbImg, 0, 0);



const fujiMap = new THREE.CanvasTexture(fujiAlbedoCanvas);

fujiMap.wrapS = THREE.RepeatWrapping;

fujiMap.wrapT = THREE.ClampToEdgeWrapping;

fujiMap.anisotropy = 8;

fujiMap.colorSpace = THREE.SRGBColorSpace;



const fujiBump = new THREE.CanvasTexture(fujiBumpCanvas);

fujiBump.wrapS = THREE.RepeatWrapping;

fujiBump.wrapT = THREE.ClampToEdgeWrapping;

fujiBump.anisotropy = 8;



// 9. Carte aérienne haute résolution 1024x1024 de la vallée de Fujiyoshida

const cityCanvas = createCanvas(1024, 1024);

const vCtx = cityCanvas.getContext("2d")!;



vCtx.fillStyle = "#56635B";

vCtx.fillRect(0, 0, 1024, 1024);



for (let i = 0; i < 650; i++) {

const gx = (Math.sin(i * 12.9898) * 0.5 + 0.5) * 1024;

const gy = (Math.cos(i * 78.233) * 0.5 + 0.5) * 1024;

const gw = 18 + (i % 42);

const gh = 14 + ((i * 7) % 36);

vCtx.fillStyle =

i % 3 === 0

? "rgba(63, 82, 66, 0.45)"

: i % 3 === 1

? "rgba(96, 104, 102, 0.42)"

: "rgba(76, 86, 82, 0.4)";

vCtx.fillRect(gx, gy, gw, gh);

}



const tinyRoofs = ["#3B4654", "#515E6E", "#6B747E", "#46525E", "#7A7672", "#313C4A"];

for (let y = 16; y < 1008; y += 7) {

for (let x = 16; x < 1008; x += 7) {

const hash = Math.sin(x * 0.17 + y * 0.31) * 43758.5453;

const frac = hash - Math.floor(hash);

const distCenter = Math.hypot((x - 512) / 480, (y - 512) / 420);

if (frac > 0.22 + distCenter * 0.45) {

vCtx.fillStyle = tinyRoofs[Math.floor(frac * tinyRoofs.length)];

vCtx.fillRect(

x + (frac - 0.5) * 2,

y + ((frac * 7) % 2),

3.4,

2.8

);

}

}

}



vCtx.strokeStyle = "#3E586E";

vCtx.lineWidth = 5;

vCtx.beginPath();

vCtx.moveTo(0, 620);

vCtx.bezierCurveTo(320, 580, 680, 660, 1024, 600);

vCtx.stroke();



vCtx.strokeStyle = "rgba(182, 188, 194, 0.55)";

vCtx.lineWidth = 2.2;

for (let r = 120; r < 920; r += 95) {

vCtx.beginPath();

vCtx.moveTo(0, r + Math.sin(r) * 18);

vCtx.lineTo(1024, r - Math.cos(r) * 22);

vCtx.stroke();



vCtx.beginPath();

vCtx.moveTo(r, 0);

vCtx.lineTo(r + Math.sin(r * 0.5) * 35, 1024);

vCtx.stroke();

}



for (let g = 0; g < 95; g++) {

const bx = ((g * 173) % 960) + 32;

const by = ((g * 293) % 960) + 32;

const br = 8 + (g % 16);

vCtx.fillStyle = "rgba(38, 60, 44, 0.78)";

vCtx.beginPath();

vCtx.arc(bx, by, br, 0, Math.PI * 2);

vCtx.fill();

}



const valleyCityMap = new THREE.CanvasTexture(cityCanvas);

valleyCityMap.anisotropy = 8;

valleyCityMap.colorSpace = THREE.SRGBColorSpace;



return {

roofTileMap,

roofTileBump,

plasterBump,

woodGrainBump,

barkGrainBump,

moonMap,

glowSpriteMap,

cloudSpriteMap,

petalSpriteMap,

fujiMap,

fujiBump,

valleyCityMap,

};

}



export const DAY_PALETTE = {

fogColor: new THREE.Color("#D4E3F0"),

fogDensity: 0.0021,

sunColor: new THREE.Color("#FFF2DC"),

sunIntensity: 2.35,

hemiSky: new THREE.Color("#A2CCF6"),

hemiGround: new THREE.Color("#8B7672"),

hemiIntensity: 1.05,

exposure: 1.06,

cloudColor: new THREE.Color("#FFFFFF"),

cloudOpacity: 0.78,

};



export const NIGHT_PALETTE = {

fogColor: new THREE.Color("#13223D"),

fogDensity: 0.002,

sunColor: new THREE.Color("#B8D4F5"),

sunIntensity: 1.25,

hemiSky: new THREE.Color("#33538A"),

hemiGround: new THREE.Color("#1B273D"),

hemiIntensity: 0.9,

exposure: 1.18,

cloudColor: new THREE.Color("#45618F"),

cloudOpacity: 0.42,

};