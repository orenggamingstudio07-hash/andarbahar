import { Component, useEffect, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import gsap from 'gsap'

const SKIN = '#e4b394'
const HAIR = '#241612'
const VEST = '#140c18'
const GOLD = '#e2b44a'
const SHIRT = '#f6f1e7'
const DEAL_FLIGHT_S = 0.95

const motionOk = () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches

function sideForStep(step, baharFirst) {
  const toBahar = baharFirst ? step % 2 === 1 : step % 2 === 0
  return toBahar ? 'bahar' : 'andar'
}

function CameraRig() {
  const { camera } = useThree()
  useEffect(() => {
    camera.lookAt(0, 1.05, 0.2)
  }, [camera])
  return null
}

function Fingers({ grip }) {
  return (
    <group ref={grip}>
      {[-0.03, -0.01, 0.01, 0.03].map((x) => (
        <mesh key={x} position={[x, -0.012, 0.045]} rotation={[0.35, 0, 0]}>
          <boxGeometry args={[0.012, 0.012, 0.045]} />
          <meshStandardMaterial color={SKIN} roughness={0.55} />
        </mesh>
      ))}
    </group>
  )
}

function Arm({ side, shoulderRef, upperRef, elbowRef, wristRef, gripRef }) {
  const sign = side === 'right' ? 1 : -1
  return (
    <group ref={shoulderRef} position={[0.24 * sign, 1.16, 0.06]}>
      <group ref={upperRef} rotation={[0.55, 0.55 * sign, -0.28 * sign]}>
        <mesh position={[0, -0.13, 0]} castShadow>
          <capsuleGeometry args={[0.045, 0.16, 4, 10]} />
          <meshStandardMaterial color={VEST} roughness={0.7} />
        </mesh>
        <group ref={elbowRef} position={[0, -0.26, 0]} rotation={[-1.75, 0, 0]}>
          <mesh position={[0, -0.11, 0]} castShadow>
            <capsuleGeometry args={[0.036, 0.14, 4, 10]} />
            <meshStandardMaterial color={SKIN} roughness={0.5} />
          </mesh>
          <group ref={wristRef} position={[0, -0.22, 0.01]}>
            <mesh castShadow>
              <boxGeometry args={[0.1, 0.032, 0.12]} />
              <meshStandardMaterial color={SKIN} roughness={0.48} />
            </mesh>
            <Fingers grip={gripRef} />
            {side === 'right' ? (
              <mesh position={[0.035, 0.012, 0.02]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.012, 0.003, 8, 16]} />
                <meshStandardMaterial color={GOLD} metalness={0.8} roughness={0.25} />
              </mesh>
            ) : null}
          </group>
        </group>
      </group>
    </group>
  )
}

function Dealer({ rig }) {
  const spine = useRef(null)
  const chest = useRef(null)
  const head = useRef(null)

  useEffect(() => {
    rig.current.spine = spine.current
    rig.current.chest = chest.current
    rig.current.head = head.current
  })

  useFrame(({ clock }) => {
    if (!motionOk() || !spine.current || !chest.current || !head.current || rig.current.busy) return
    const t = clock.elapsedTime
    spine.current.rotation.x = Math.sin(t * 1.35) * 0.018
    chest.current.rotation.y = Math.sin(t * 0.65) * 0.025
    head.current.rotation.y = Math.sin(t * 0.45) * 0.05
    head.current.rotation.x = 0.06 + Math.sin(t * 1.05) * 0.012
  })

  return (
    <group position={[0, -0.08, 0]}>
      <group ref={spine} position={[0, 0.72, 0]}>
        <mesh position={[0, 0.12, 0]} castShadow>
          <capsuleGeometry args={[0.16, 0.28, 6, 12]} />
          <meshStandardMaterial color={VEST} roughness={0.68} />
        </mesh>
        <mesh position={[0, 0.28, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <capsuleGeometry args={[0.055, 0.28, 4, 8]} />
          <meshStandardMaterial color={VEST} roughness={0.68} />
        </mesh>
        <mesh position={[0, 0.16, 0.12]}>
          <boxGeometry args={[0.09, 0.16, 0.02]} />
          <meshStandardMaterial color={SHIRT} roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.28, 0.1]}>
          <boxGeometry args={[0.18, 0.028, 0.03]} />
          <meshStandardMaterial color={GOLD} metalness={0.7} roughness={0.28} />
        </mesh>
        {[0.05, 0, -0.05].map((y) => (
          <mesh key={y} position={[0, 0.16 + y, 0.135]}>
            <sphereGeometry args={[0.012, 10, 8]} />
            <meshStandardMaterial color={GOLD} metalness={0.75} roughness={0.25} />
          </mesh>
        ))}
        <group ref={chest} position={[0, 0.38, 0.02]}>
          <mesh position={[0, 0.06, 0]} castShadow>
            <capsuleGeometry args={[0.048, 0.06, 4, 8]} />
            <meshStandardMaterial color={SKIN} roughness={0.5} />
          </mesh>
          <group ref={head} position={[0, 0.2, 0.02]}>
            <mesh castShadow>
              <sphereGeometry args={[0.155, 32, 24]} />
              <meshStandardMaterial color={SKIN} roughness={0.46} />
            </mesh>
            <mesh position={[0, 0.08, -0.02]} scale={[1.02, 0.55, 0.9]}>
              <sphereGeometry args={[0.15, 24, 16]} />
              <meshStandardMaterial color={HAIR} roughness={0.6} />
            </mesh>
            <mesh position={[-0.12, -0.02, 0]} rotation={[0.1, 0, 0.35]}>
              <capsuleGeometry args={[0.03, 0.14, 4, 8]} />
              <meshStandardMaterial color={HAIR} roughness={0.6} />
            </mesh>
            <mesh position={[0.12, -0.02, 0]} rotation={[0.1, 0, -0.35]}>
              <capsuleGeometry args={[0.03, 0.14, 4, 8]} />
              <meshStandardMaterial color={HAIR} roughness={0.6} />
            </mesh>
            <mesh position={[-0.05, 0.035, 0.13]}>
              <sphereGeometry args={[0.014, 12, 10]} />
              <meshStandardMaterial color="#2b211c" roughness={0.28} />
            </mesh>
            <mesh position={[0.05, 0.035, 0.13]}>
              <sphereGeometry args={[0.014, 12, 10]} />
              <meshStandardMaterial color="#2b211c" roughness={0.28} />
            </mesh>
            <mesh position={[-0.05, 0.055, 0.125]} rotation={[0, 0, 0.35]}>
              <boxGeometry args={[0.028, 0.006, 0.008]} />
              <meshStandardMaterial color={HAIR} roughness={0.5} />
            </mesh>
            <mesh position={[0.05, 0.055, 0.125]} rotation={[0, 0, -0.35]}>
              <boxGeometry args={[0.028, 0.006, 0.008]} />
              <meshStandardMaterial color={HAIR} roughness={0.5} />
            </mesh>
            <mesh position={[0, 0.0, 0.145]}>
              <sphereGeometry args={[0.014, 10, 8]} />
              <meshStandardMaterial color="#d7a48a" roughness={0.4} />
            </mesh>
            <mesh position={[0, -0.045, 0.14]}>
              <boxGeometry args={[0.045, 0.01, 0.012]} />
              <meshStandardMaterial color="#a15a58" roughness={0.42} />
            </mesh>
            <mesh position={[-0.155, -0.01, 0.02]} rotation={[0, 0, Math.PI / 2]}>
              <torusGeometry args={[0.016, 0.004, 8, 16]} />
              <meshStandardMaterial color={GOLD} metalness={0.85} roughness={0.22} />
            </mesh>
            <mesh position={[0.155, -0.01, 0.02]} rotation={[0, 0, Math.PI / 2]}>
              <torusGeometry args={[0.016, 0.004, 8, 16]} />
              <meshStandardMaterial color={GOLD} metalness={0.85} roughness={0.22} />
            </mesh>
          </group>
        </group>
      </group>
      <Arm
        side="right"
        shoulderRef={(node) => { rig.current.rightShoulder = node }}
        upperRef={(node) => { rig.current.rightUpper = node }}
        elbowRef={(node) => { rig.current.rightElbow = node }}
        wristRef={(node) => { rig.current.rightWrist = node }}
        gripRef={(node) => { rig.current.rightGrip = node }}
      />
      <Arm
        side="left"
        shoulderRef={(node) => { rig.current.leftShoulder = node }}
        upperRef={(node) => { rig.current.leftUpper = node }}
        elbowRef={(node) => { rig.current.leftElbow = node }}
        wristRef={(node) => { rig.current.leftWrist = node }}
        gripRef={(node) => { rig.current.leftGrip = node }}
      />
    </group>
  )
}

function Deck({ stackRef }) {
  return (
    <group ref={stackRef} position={[0, 0.98, 0.48]} rotation={[-0.5, 0, 0]}>
      {Array.from({ length: 8 }, (_, index) => (
        <mesh key={index} position={[0, index * 0.01, 0]}>
          <boxGeometry args={[0.2, 0.008, 0.28]} />
          <meshStandardMaterial color="#f3efe6" roughness={0.5} />
        </mesh>
      ))}
      {Array.from({ length: 8 }, (_, index) => (
        <mesh key={`back-${index}`} position={[0, index * 0.01 + 0.003, 0]}>
          <boxGeometry args={[0.18, 0.003, 0.26]} />
          <meshStandardMaterial color="#8d1a28" roughness={0.42} />
        </mesh>
      ))}
      <mesh position={[0, 0.1, 0]} rotation={[0, 0, Math.PI / 4]}>
        <boxGeometry args={[0.04, 0.006, 0.04]} />
        <meshStandardMaterial color={GOLD} metalness={0.65} roughness={0.3} />
      </mesh>
    </group>
  )
}

function cardMaterials(card) {
  const materials = []
  card.traverse((node) => {
    if (node.material) materials.push(node.material)
  })
  return materials
}

function FlyingCard({ cardRef }) {
  return (
    <group ref={cardRef} visible={false} position={[0.12, 0.78, 0.5]}>
      <mesh>
        <boxGeometry args={[0.2, 0.008, 0.28]} />
        <meshStandardMaterial color="#f3efe6" roughness={0.45} transparent opacity={1} />
      </mesh>
      <mesh position={[0, 0.004, 0]}>
        <boxGeometry args={[0.18, 0.003, 0.26]} />
        <meshStandardMaterial color="#8d1a28" roughness={0.4} transparent opacity={1} />
      </mesh>
    </group>
  )
}

function poseArm(timeline, upper, elbow, wrist, grip, pose, at) {
  const ease = pose.ease || 'power2.inOut'
  timeline.to(upper.rotation, { x: pose.upperX, y: pose.upperY, z: pose.upperZ, duration: pose.duration, ease }, at)
  timeline.to(elbow.rotation, { x: pose.elbowX, duration: pose.duration, ease }, at)
  timeline.to(wrist.rotation, { x: pose.wristX, z: pose.wristZ || 0, duration: pose.duration, ease }, at)
  timeline.to(grip.rotation, { x: pose.grip, duration: pose.duration, ease }, at)
}

const REACH = { upperX: 1.15, upperY: 0.2, upperZ: -0.15, elbowX: -1.9, wristX: 0.35, grip: 0.8, duration: 0.22 }
const REST = { upperX: 0.55, upperY: 0.55, upperZ: -0.28, elbowX: -1.75, wristX: 0.1, grip: 0.25, duration: 0.24 }
const ANDAR = { upperX: 0.7, upperY: 1.15, upperZ: 0.35, elbowX: -0.55, wristX: 0.05, wristZ: 0.25, grip: 0.15, duration: 0.42, ease: 'power2.out' }
const BAHAR = { upperX: 0.7, upperY: -0.7, upperZ: -0.85, elbowX: -0.55, wristX: 0.05, wristZ: -0.2, grip: 0.15, duration: 0.42, ease: 'power2.out' }
const MIDDLE = { upperX: 0.85, upperY: 0.05, upperZ: 0.05, elbowX: -0.4, wristX: -0.05, grip: 0.1, duration: 0.4, ease: 'power2.out' }

function DealerAct({ rig, cardRef, roundId, phase, hasMiddle, shown, baharFirst }) {
  const timeline = useRef(null)
  const seen = useRef(false)
  const shownRef = useRef(0)
  const middleFor = useRef(null)

  useEffect(() => {
    const card = cardRef.current
    const right = rig.current
    if (!card || !right.rightUpper) return undefined
    if (!seen.current) {
      seen.current = true
      shownRef.current = shown
      middleFor.current = hasMiddle ? roundId : null
      return undefined
    }

    const play = (pose, target) => {
      if (!motionOk() || !right.rightUpper) return
      timeline.current?.kill()
      rig.current.busy = true
      const materials = cardMaterials(card)
      card.visible = true
      materials.forEach((material) => {
        material.opacity = 1
      })
      card.position.set(0.12, 0.74, 0.55)
      card.rotation.set(-0.7, 0.08, 0)
      const tl = gsap.timeline({
        onComplete: () => {
          rig.current.busy = false
          card.visible = false
        },
      })
      poseArm(tl, right.rightUpper, right.rightElbow, right.rightWrist, right.rightGrip, REACH, 0)
      poseArm(tl, right.rightUpper, right.rightElbow, right.rightWrist, right.rightGrip, pose, 0.24)
      tl.to(card.position, {
        x: target[0],
        y: target[1],
        z: target[2],
        duration: DEAL_FLIGHT_S * 0.55,
        ease: 'power2.out',
      }, 0.24)
      tl.to(materials, { opacity: 0, duration: 0.12 }, DEAL_FLIGHT_S - 0.17)
      poseArm(tl, right.rightUpper, right.rightElbow, right.rightWrist, right.rightGrip, REST, DEAL_FLIGHT_S - 0.23)
      timeline.current = tl
    }

    if (hasMiddle && middleFor.current !== roundId) {
      middleFor.current = roundId
      play(MIDDLE, [0, 0.62, 1.05])
    }
    if (shown > shownRef.current && shown === shownRef.current + 1) {
      const side = sideForStep(shown, baharFirst)
      play(side === 'bahar' ? BAHAR : ANDAR, side === 'bahar' ? [0.95, 0.7, 0.72] : [-0.95, 0.7, 0.72])
    }
    shownRef.current = shown
    return undefined
  }, [baharFirst, cardRef, hasMiddle, phase, rig, roundId, shown])

  useEffect(() => {
    if (phase !== 'betting' || !motionOk()) return undefined
    const wrist = rig.current.leftWrist
    if (!wrist) return undefined
    const loop = gsap.to(wrist.rotation, {
      z: 0.4,
      duration: 0.42,
      ease: 'sine.inOut',
      yoyo: true,
      repeat: -1,
    })
    return () => loop.kill()
  }, [phase, rig])

  useEffect(() => () => timeline.current?.kill(), [])

  return null
}

function Scene({ roundId, phase, hasMiddle, shown, baharFirst }) {
  const rig = useRef({})
  const cardRef = useRef(null)
  const stackRef = useRef(null)

  useEffect(() => {
    const stack = stackRef.current
    if (!stack) return
    const left = Math.max(3, 9 - shown)
    gsap.to(stack.scale, { y: left / 9, duration: 0.3, ease: 'power1.out' })
  }, [shown])

  return (
    <>
      <CameraRig />
      <ambientLight intensity={0.62} />
      <directionalLight position={[1.1, 2.2, 2.1]} intensity={2.4} color="#fff6e8" />
      <directionalLight position={[-1.2, 1.1, -0.6]} intensity={0.7} color="#e2b44a" />
      <group position={[0, 0.02, 0]} scale={0.86}>
        <Dealer rig={rig} />
        <Deck stackRef={stackRef} />
        <FlyingCard cardRef={cardRef} />
      </group>
      <DealerAct
        rig={rig}
        cardRef={cardRef}
        roundId={roundId}
        phase={phase}
        hasMiddle={hasMiddle}
        shown={shown}
        baharFirst={baharFirst}
      />
    </>
  )
}

class DealerBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { failed: false }
  }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (this.state.failed) return null
    return this.props.children
  }
}

export default function DealerScene(props) {
  useEffect(() => {
    const kick = () => window.dispatchEvent(new Event('resize'))
    const frame = requestAnimationFrame(kick)
    const later = window.setTimeout(kick, 180)
    return () => {
      cancelAnimationFrame(frame)
      window.clearTimeout(later)
    }
  }, [])

  return (
    <DealerBoundary>
      <div className="dealer-stage">
        <Canvas
          dpr={[1, 1.5]}
          gl={{ alpha: true, antialias: true }}
          camera={{ position: [0, 1.2, 1.95], fov: 28 }}
          onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
        >
          <Scene {...props} />
        </Canvas>
      </div>
    </DealerBoundary>
  )
}
