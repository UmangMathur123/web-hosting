/* ============================================================
   main.js — Shared logic for all pages
   Three.js hero, scroll effects, 3D tilt, navbar, AOS
   ============================================================ */
import './style.css'
import AOS from 'aos'
import 'aos/dist/aos.css'

// ─── AOS Init ───────────────────────────────────────────────
AOS.init({ duration: 700, easing: 'ease-out-cubic', once: true, offset: 60 })

// ─── Navbar Scroll Effect ────────────────────────────────────
const navbar = document.getElementById('navbar')
if (navbar) {
  window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 40)
  })
}

// ─── Mobile Menu ─────────────────────────────────────────────
const menuBtn  = document.getElementById('menuBtn')
const closeBtn = document.getElementById('mobileClose')
const mobileMenu = document.getElementById('mobileMenu')
if (menuBtn && mobileMenu) {
  menuBtn.addEventListener('click',  () => mobileMenu.classList.add('open'))
  closeBtn?.addEventListener('click', () => mobileMenu.classList.remove('open'))
}

// ─── Active Nav Link ──────────────────────────────────────────
const page = location.pathname.split('/').pop() || 'index.html'
document.querySelectorAll('.nav-link').forEach(link => {
  const href = link.getAttribute('href') || ''
  if (href === page || (page === '' && href === 'index.html') ||
      (page === 'index.html' && href === 'index.html')) {
    link.classList.add('active')
  }
})

// ─── 3D Tilt Cards ───────────────────────────────────────────
document.querySelectorAll('.tilt-card').forEach(card => {
  card.addEventListener('mousemove', e => {
    const rect = card.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    const cx = rect.width  / 2
    const cy = rect.height / 2
    const rotX = ((y - cy) / cy) * -10
    const rotY = ((x - cx) / cx) *  10
    card.style.transform = `perspective(800px) rotateX(${rotX}deg) rotateY(${rotY}deg) translateZ(12px)`
  })
  card.addEventListener('mouseleave', () => {
    card.style.transform = 'perspective(800px) rotateX(0) rotateY(0) translateZ(0)'
    card.style.transition = 'transform 0.5s cubic-bezier(0.23,1,0.32,1)'
  })
  card.addEventListener('mouseenter', () => {
    card.style.transition = 'transform 0.1s ease'
  })
})

// ─── Stat Counter Animation ───────────────────────────────────
function animateCounter(el) {
  const target = parseFloat(el.dataset.target)
  const suffix = el.dataset.suffix || ''
  const prefix = el.dataset.prefix || ''
  const isFloat = target % 1 !== 0
  let start = 0
  const duration = 2000
  const startTime = performance.now()
  const tick = (now) => {
    const elapsed = now - startTime
    const progress = Math.min(elapsed / duration, 1)
    const eased = 1 - Math.pow(1 - progress, 3)
    const current = start + (target - start) * eased
    el.textContent = prefix + (isFloat ? current.toFixed(1) : Math.floor(current)) + suffix
    if (progress < 1) requestAnimationFrame(tick)
    else el.textContent = prefix + target + suffix
  }
  requestAnimationFrame(tick)
}

const statEls = document.querySelectorAll('.stat-number[data-target]')
if (statEls.length) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) { animateCounter(e.target); io.unobserve(e.target) }
    })
  }, { threshold: 0.5 })
  statEls.forEach(el => io.observe(el))
}

// ─── Three.js Hero (only on home page) ───────────────────────
const heroCanvas = document.getElementById('heroCanvas')
if (heroCanvas) {
  import('three').then(THREE => {
    const scene    = new THREE.Scene()
    const camera   = new THREE.PerspectiveCamera(55, heroCanvas.clientWidth / heroCanvas.clientHeight, 0.1, 100)
    camera.position.set(0, 0, 4.5)

    const renderer = new THREE.WebGLRenderer({ canvas: heroCanvas, alpha: true, antialias: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(heroCanvas.clientWidth, heroCanvas.clientHeight)
    renderer.setClearColor(0x000000, 0)
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.2

    // Chrome-like environment
    const pmremGen = new THREE.PMREMGenerator(renderer)
    pmremGen.compileEquirectangularShader()

    // Main shape — torus knot (chrome glossy)
    const geometry = new THREE.TorusKnotGeometry(1, 0.38, 160, 32, 2, 3)
    const material = new THREE.MeshStandardMaterial({
      color: 0xFF3B30,
      metalness: 0.95,
      roughness: 0.05,
      envMapIntensity: 2.5,
    })
    const mesh = new THREE.Mesh(geometry, material)
    scene.add(mesh)

    // Outer glow ring
    const ringGeo = new THREE.TorusGeometry(1.6, 0.015, 16, 100)
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xFF7A00, transparent: true, opacity: 0.5 })
    const ring = new THREE.Mesh(ringGeo, ringMat)
    ring.rotation.x = Math.PI / 2.5
    scene.add(ring)

    // Particle field
    const particleCount = 220
    const positions = new Float32Array(particleCount * 3)
    for (let i = 0; i < particleCount * 3; i++) positions[i] = (Math.random() - 0.5) * 8
    const pGeo = new THREE.BufferGeometry()
    pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    const pMat = new THREE.PointsMaterial({ color: 0xE4232C, size: 0.025, transparent: true, opacity: 0.6 })
    const particles = new THREE.Points(pGeo, pMat)
    scene.add(particles)

    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.4)
    scene.add(ambientLight)
    const pointLight1 = new THREE.PointLight(0xFF3B30, 4, 12)
    pointLight1.position.set(3, 3, 3)
    scene.add(pointLight1)
    const pointLight2 = new THREE.PointLight(0xFF7A00, 3, 12)
    pointLight2.position.set(-3, -2, 2)
    scene.add(pointLight2)
    const dirLight = new THREE.DirectionalLight(0xffffff, 1.2)
    dirLight.position.set(0, 5, 5)
    scene.add(dirLight)

    // Mouse parallax
    let mx = 0, my = 0
    window.addEventListener('mousemove', e => {
      mx = (e.clientX / window.innerWidth  - 0.5) * 2
      my = (e.clientY / window.innerHeight - 0.5) * 2
    })

    // Resize
    window.addEventListener('resize', () => {
      const w = heroCanvas.clientWidth, h = heroCanvas.clientHeight
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    })

    // Animate
    const clock = new THREE.Clock()
    ;(function animate() {
      requestAnimationFrame(animate)
      const t = clock.getElapsedTime()
      mesh.rotation.x = t * 0.4 + my * 0.15
      mesh.rotation.y = t * 0.6 + mx * 0.15
      ring.rotation.z = t * 0.2
      particles.rotation.y = t * 0.04
      pointLight1.position.x = Math.sin(t * 0.7) * 3
      pointLight1.position.y = Math.cos(t * 0.5) * 3
      renderer.render(scene, camera)
    })()
  })
}
