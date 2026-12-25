import { useEffect, useRef } from "react";
import * as THREE from "three";
import { makeGifts } from "./gifts.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

const clamp01 = (x) => Math.min(Math.max(x, 0), 1);
// ease-out with a small overshoot, for the "pop-in"
const ease = (x) => {
  const t = clamp01(x) - 1;
  return 1 + 2.7 * t ** 3 + 1.7 * t ** 2;
};
const rand = (a, b) => a + Math.random() * (b - a);
const radiusAt = (y) => 2.3 * (1 - y / 6) + 0.08; // cone from y=0 to y=6

function glowPoints(positions, colors, size, falling = false) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  const mat = new THREE.ShaderMaterial({
    uniforms: { clock: { value: 0 }, size: { value: size }, height: { value: 800 } },
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      uniform float clock, size, height;
      varying vec3 vColor;
      varying float vGlow;
      void main() {
        vec3 p = position;
        ${falling ? "p.y = mod(p.y - clock * 0.25, 9.0) - 1.0;" : ""}
        ${falling ? `
        vGlow = 0.7 + 0.3 * sin(clock * 3.0 + position.x * 17.0 + position.z * 11.0);
        ` : `
        // position.y rises along the spiral, so it doubles as "distance up the string"
        float lit = smoothstep(0.0, 0.25, clock * 1.6 - position.y); // switch on upwards
        float wave = pow(0.5 + 0.5 * sin(position.y * 5.0 - clock * 6.0), 4.0); // travels up
        float seed = fract(sin(dot(position.xz, vec2(12.9898, 78.233))) * 43758.5453);
        float blink = smoothstep(-0.25, 0.25, sin(clock * 4.0 + seed * 6.2832));
        vGlow = lit * min(mix(0.15, 0.8, blink) + wave, 1.0);
        `}
        vColor = color;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = size * height / -mv.z${falling ? "" : " * (0.8 + 0.5 * wave)"};
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      varying vec3 vColor;
      varying float vGlow;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float a = smoothstep(1.0, 0.0, d);
        gl_FragColor = vec4(vColor, a * a * vGlow);
      }`,
  });
  return new THREE.Points(geo, mat);
}

function makeNeedles(count) {
  const pos = [], col = [];
  const c = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const y = 6 * (1 - Math.sqrt(Math.random())); // more needles lower down
    const a = rand(0, Math.PI * 2);
    const r = radiusAt(y) * rand(0.45, 1);
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    const len = rand(0.1, 0.24);
    pos.push(x, y, z);
    pos.push(x + Math.cos(a + rand(-0.8, 0.8)) * len, y - rand(-0.03, 0.12),
             z + Math.sin(a + rand(-0.8, 0.8)) * len);
    c.setHSL(rand(0.36, 0.42), rand(0.45, 0.7), rand(0.025, 0.11));
    col.push(c.r, c.g, c.b, c.r * 1.5, c.g * 1.5, c.b * 1.5);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  return new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ vertexColors: true }));
}

function makeStar() {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.17 : 0.42;
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    shape[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r);
  }
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.08, bevelThickness: 0.05, bevelSize: 0.03, bevelSegments: 1,
  });
  geo.center();
  return new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
    color: 0xffc94a, metalness: 0.8, roughness: 0.3,
    emissive: 0x7a4b00, flatShading: true,
  }));
}

// A satin ribbon carrying the greeting, circling the tree
function makeRibbon() {
  const canvas = document.createElement("canvas");
  canvas.width = 4096;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#9e0f1e";
  ctx.fillRect(0, 0, 4096, 128);
  ctx.fillStyle = "#ffd66b";
  ctx.fillRect(0, 7, 4096, 6);
  ctx.fillRect(0, 115, 4096, 6);
  ctx.font = "bold 70px Georgia, serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("\u2726  MERRY CHRISTMAS  \u2726", 1024, 66, 1960);
  ctx.fillText("\u2726  HAPPY NEW YEAR 2027  \u2726", 3072, 66, 1960);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const geo = new THREE.CylinderGeometry(2.55, 2.55, 0.5, 128, 1, true);
  const front = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: texture }));
  const back = new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({ color: 0x5c0912, side: THREE.BackSide })
  );
  const spin = new THREE.Group();
  spin.add(front, back);
  const tilt = new THREE.Group();
  tilt.add(spin);
  tilt.position.y = 1.5;
  tilt.rotation.set(0.04, 0, -0.14);
  return { tilt, spin, texture };
}

export default function ChristmasTree({ active, onSelect, onStar }) {
  const mount = useRef(null);
  // refs let the animation loop see new props without rebuilding the scene
  const activeRef = useRef(active);
  const selectRef = useRef(onSelect);
  const starRef = useRef(onStar);
  useEffect(() => {
    activeRef.current = active;
    selectRef.current = onSelect;
    starRef.current = onStar;
  }, [active, onSelect, onStar]);

  useEffect(() => {
    const el = mount.current;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const cam = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const env = pmrem.fromScene(room, 0.04);
    scene.environment = env.texture;
    scene.environmentIntensity = 0.6;
    const sun = new THREE.DirectionalLight(0xfff1d6, 1.5);
    sun.position.set(3, 6, 5);
    scene.add(sun);

    const tree = new THREE.Group();
    scene.add(tree);
    tree.add(makeNeedles(18000));

    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.26, 0.8, 16),
      new THREE.MeshStandardMaterial({ color: 0x3b2414, roughness: 1 })
    );
    trunk.position.y = -0.3;
    tree.add(trunk);

    // Ornaments, spread evenly with the golden angle
    const ball = new THREE.SphereGeometry(1, 24, 16);
    const mats = [0xc0121f, 0xc0121f, 0xe0a526, 0xeee3c6].map(
      (color) => new THREE.MeshStandardMaterial({ color, metalness: 0.7, roughness: 0.2 })
    );
    const items = [];
    const COUNT = 60;
    for (let i = 0; i < COUNT; i++) {
      const y = 0.25 + 5.8 * (1 - Math.sqrt(1 - (i / COUNT) * 0.96));
      const a = i * 2.39996;
      const size = rand(0.09, 0.14);
      const holder = new THREE.Group(); // holder pops in, mesh keeps its size
      const mesh = new THREE.Mesh(ball, mats[i % mats.length]);
      mesh.scale.setScalar(size);
      holder.add(mesh);
      holder.position.set(Math.cos(a) * (radiusAt(y) + 0.1), y, Math.sin(a) * (radiusAt(y) + 0.1));
      tree.add(holder);
      items.push({ obj: holder, delay: 0.3 + y * 0.45, duration: 0.6 });
    }

    // Spiral string of fairy lights
    const lp = [], lc = [];
    for (let i = 0; i < 320; i++) {
      const t = i / 320;
      const y = 0.15 + t * 5.6;
      const a = t * Math.PI * 2 * 6;
      const r = radiusAt(y) + 0.14;
      lp.push(Math.cos(a) * r, y, Math.sin(a) * r);
      lc.push(1, 0.72, 0.25);
    }
    const lights = glowPoints(lp, lc, 0.17);
    tree.add(lights);

    const sp = [], sc = [];
    for (let i = 0; i < 450; i++) {
      sp.push(rand(-7, 7), rand(0, 9), rand(-6, 3));
      sc.push(0.8, 0.9, 1);
    }
    const snow = glowPoints(sp, sc, 0.06, true);
    snow.frustumCulled = false;
    scene.add(snow);

    // Soft pool of light on the floor
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 256;
    const ctx = canvas.getContext("2d");
    const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, "rgba(220,240,255,0.55)");
    g.addColorStop(1, "rgba(220,240,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    const floorTex = new THREE.CanvasTexture(canvas);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(8, 8),
      new THREE.MeshBasicMaterial({ map: floorTex, transparent: true, depthWrite: false })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.7;
    scene.add(floor);

    const star = makeStar();
    star.position.y = 6.3;
    tree.add(star);
    items.push({ obj: star, delay: 3.2, duration: 0.8 });

    const ribbon = makeRibbon();
    scene.add(ribbon.tilt);

    const gifts = makeGifts();
    scene.add(gifts.group);

    // pulsing glow and a generous tap target for the star
    const starGlow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: gifts.texture, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending,
    }));
    starGlow.position.set(0, 6.3, -0.2);
    const starHit = new THREE.Mesh(
      new THREE.SphereGeometry(0.6),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    starHit.position.set(0, 6.3, 0);
    scene.add(starGlow, starHit);

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const aim = (event) => {
      const box = renderer.domElement.getBoundingClientRect();
      pointer.set(
        ((event.clientX - box.left) / box.width) * 2 - 1,
        -((event.clientY - box.top) / box.height) * 2 + 1
      );
      raycaster.setFromCamera(pointer, cam);
    };
    const starAt = (event) => {
      aim(event);
      return raycaster.intersectObject(starHit).length > 0;
    };
    const giftAt = (event) => {
      aim(event);
      return raycaster.intersectObjects(gifts.targets)[0]?.object.userData.index;
    };
    const onClick = (event) => {
      if (starAt(event)) return starRef.current();
      const index = giftAt(event);
      if (index !== undefined) selectRef.current(index);
    };
    const onMove = (event) => {
      renderer.domElement.style.cursor = starAt(event) || giftAt(event) !== undefined ? "pointer" : "";
    };
    renderer.domElement.addEventListener("click", onClick);
    renderer.domElement.addEventListener("pointermove", onMove);

    const resize = () => {
      const w = el.clientWidth || 1, h = el.clientHeight || 1;
      renderer.setSize(w, h);
      cam.aspect = w / h;
      // pull back on narrow screens so the whole tree fits
      const half = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
      const dist = Math.max(4.1 / half, 2.8 / (half * cam.aspect));
      cam.position.set(0, 3.8, dist);
      cam.lookAt(0, 3, 0);
      cam.updateProjectionMatrix();
      gifts.layout(half * (dist - 1.2) * cam.aspect);
      const px = renderer.domElement.height / (2 * half);
      lights.material.uniforms.height.value = px;
      snow.material.uniforms.height.value = px;
    };
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    resize();

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let id, start, last;

    const frame = (now) => {
      start ??= now;
      const dt = Math.min((now - (last ?? now)) / 1000, 0.1);
      last = now;
      const time = still ? 10 : (now - start) / 1000;
      for (const { obj, delay, duration } of items) {
        const s = ease((time - delay) / duration);
        obj.visible = s > 0;
        obj.scale.setScalar(Math.max(s, 0.001));
      }
      const angle = still ? 0 : time * 0.35;
      tree.rotation.y = angle;
      star.rotation.y = -angle + (still ? 0 : 0.22 * Math.sin(time * 1.6));
      ribbon.spin.rotation.y = still ? -Math.PI / 2 : -time * 0.35;
      lights.material.uniforms.clock.value = time;
      snow.material.uniforms.clock.value = time;
      gifts.update((now - start) / 1000, dt, activeRef.current, still);
      const pulse = still ? 0.5 : 0.5 + 0.5 * Math.sin(time * 3);
      starGlow.visible = time > 3.4;
      starGlow.scale.setScalar(1.3 + 0.8 * pulse);
      starGlow.material.opacity = 0.35 + 0.45 * pulse;
      renderer.render(scene, cam);
      id = requestAnimationFrame(frame);
    };
    id = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(id);
      observer.disconnect();
      scene.traverse((o) => {
        o.geometry?.dispose();
        o.material?.dispose();
      });
      floorTex.dispose();
      gifts.texture.dispose();
      ribbon.texture.dispose();
      env.dispose();
      room.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return (
    <div
      ref={mount}
      role="img"
      aria-label="Animated 3D Christmas tree"
      style={{
        width: "100%",
        height: "100dvh",
        overflow: "hidden",
        background: "radial-gradient(circle at 50% 55%, #14574a, #04141a 75%)",
      }}
    />
  );
}
