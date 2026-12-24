import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

// Home positions: two gifts on each side of the tree
const SPOTS = [
  { side: -1, x: 1.8, y: 4.5 },
  { side: 1, x: 1.8, y: 4.1 },
  { side: -1, x: 2.25, y: 2.7 },
  { side: 1, x: 2.25, y: 2.4 },
]
const SHOWCASE = new THREE.Vector3(0, 4.3, 3.6) // where an opened gift flies to
const smooth = (x) => x * x * (3 - 2 * x)

export function makeGifts() {
  const red = new THREE.MeshStandardMaterial({ color: 0xc40f16, roughness: 0.4, metalness: 0.2 })
  const gold = new THREE.MeshStandardMaterial({
    color: 0xffc14d, roughness: 0.28, metalness: 0.85, emissive: 0x4a2a00,
  })
  const body = new RoundedBoxGeometry(0.56, 0.48, 0.56, 4, 0.07)
  const lidBox = new RoundedBoxGeometry(0.62, 0.18, 0.62, 4, 0.05)
  const bandX = new THREE.BoxGeometry(0.11, 0.49, 0.575)
  const bandZ = new THREE.BoxGeometry(0.575, 0.49, 0.11)
  const capX = new THREE.BoxGeometry(0.11, 0.19, 0.635)
  const capZ = new THREE.BoxGeometry(0.635, 0.19, 0.11)
  const loop = new THREE.TorusGeometry(0.11, 0.035, 10, 32)
  const knot = new THREE.SphereGeometry(0.06, 16, 12)

  const dot = document.createElement('canvas')
  dot.width = dot.height = 64
  const ctx = dot.getContext('2d')
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  g.addColorStop(0, '#fff6c8')
  g.addColorStop(1, 'rgba(255,180,40,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 64, 64)
  const texture = new THREE.CanvasTexture(dot)
  texture.colorSpace = THREE.SRGBColorSpace

  const glow = () => ({ map: texture, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })

  const gifts = SPOTS.map((spot, index) => {
    const root = new THREE.Group()
    const box = new THREE.Group()
    box.add(new THREE.Mesh(body, red), new THREE.Mesh(bandX, gold), new THREE.Mesh(bandZ, gold))

    const lid = new THREE.Group()
    lid.position.y = 0.3
    lid.add(new THREE.Mesh(lidBox, red), new THREE.Mesh(capX, gold), new THREE.Mesh(capZ, gold))
    for (const dir of [-1, 1]) {
      const bow = new THREE.Mesh(loop, gold)
      bow.position.set(dir * 0.11, 0.17, 0)
      bow.rotation.z = -dir * 0.5
      bow.scale.y = 0.7
      lid.add(bow)
    }
    const middle = new THREE.Mesh(knot, gold)
    middle.position.y = 0.11
    lid.add(middle)

    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ ...glow(), opacity: 0.3 }))
    halo.scale.setScalar(1.6)

    const points = []
    for (let i = 0; i < 90; i++) {
      const a = Math.random() * Math.PI * 2
      const r = Math.random() * 0.8
      points.push(Math.cos(a) * r, Math.random() * 1.1, Math.sin(a) * r)
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
    const sparks = new THREE.Points(geo, new THREE.PointsMaterial({ ...glow(), size: 0.14 }))
    sparks.position.y = 0.2

    // generous invisible target so the gift is easy to tap
    const hit = new THREE.Mesh(
      new THREE.SphereGeometry(0.62),
      new THREE.MeshBasicMaterial({ visible: false }),
    )
    hit.userData.index = index

    root.add(halo, box, lid, sparks, hit)
    return { root, box, lid, halo, sparks, hit, spot, open: 0, home: new THREE.Vector3() }
  })

  return {
    group: new THREE.Group().add(...gifts.map((gift) => gift.root)),
    targets: gifts.map((gift) => gift.hit),
    texture,
    // keep the side gifts on screen on narrow phones
    layout(halfWidth) {
      const stretch = THREE.MathUtils.clamp((halfWidth - 0.45) / 2.35, 0.8, 1.45)
      for (const { home, spot } of gifts) home.set(spot.side * spot.x * stretch, spot.y, 1.2)
    },
    update(time, dt, active, still) {
      gifts.forEach((gift, i) => {
        const step = dt / 0.9
        gift.open += THREE.MathUtils.clamp((active === i ? 1 : 0) - gift.open, -step, step)
        const k = smooth(gift.open)
        const bob = still ? 0 : Math.sin(time * 1.4 + i * 1.7) * 0.14 * (1 - k)

        gift.root.position.lerpVectors(gift.home, SHOWCASE, k)
        gift.root.position.y += bob + Math.sin(k * Math.PI) * 0.6 // arc while flying
        gift.root.scale.setScalar(1 + 0.5 * k)

        const turn = still ? 0.5 : Math.sin(time * 0.6 + i) * 0.6
        gift.box.rotation.y = turn * (1 - k) + 0.6 * k + Math.PI * 2 * k
        const pop = smooth(THREE.MathUtils.clamp((gift.open - 0.55) / 0.45, 0, 1))
        gift.lid.rotation.set(-0.5 * pop, gift.box.rotation.y, 0.7 * pop)
        gift.lid.position.set(-0.45 * pop, 0.3 + 0.55 * pop, 0)

        gift.halo.material.opacity = 0.22 + 0.6 * pop + (still ? 0 : 0.08 * Math.sin(time * 3 + i))
        gift.sparks.visible = pop > 0
        gift.sparks.scale.setScalar(0.2 + pop)
        gift.sparks.rotation.y = time * 0.8
      })
    },
  }
}
