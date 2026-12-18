use rapier3d::prelude::*;
use wasm_bindgen::prelude::*;
const N: usize = 2048;
const M: usize = 64;
type Point2D = [f32; 2];
// Clip the bevelled block perimeter in local coordinates. A vertical cutting
// plane intersects the extrusion in a rectangle between the two new vertices.
fn slice(out: &mut [f32], nx: f32, ny: f32, d: f32) -> usize {
    let hull = [
        [-0.48, -0.36],
        [-0.36, -0.48],
        [0.36, -0.48],
        [0.48, -0.36],
        [0.48, 0.36],
        [0.36, 0.48],
        [-0.36, 0.48],
        [-0.48, 0.36],
    ];
    let dist = |p: Point2D| p[0] * nx + p[1] * ny - d;
    let mut poly = [[0.; 2]; 12];
    let mut n = 0;
    for i in 0..8 {
        let (a, b) = (hull[i], hull[(i + 1) % 8]);
        let (u, v) = (dist(a), dist(b));
        if u >= 0. {
            poly[n] = a;
            n += 1;
        }
        if (u >= 0.) != (v >= 0.) {
            let t = u / (u - v);
            poly[n] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
            n += 1;
        }
    }
    let mut w = 0;
    let mut emit = |p: Point2D, z: f32, cap: f32| {
        out[w..w + 4].copy_from_slice(&[p[0], p[1], z, cap]);
        w += 4;
    };
    for i in 0..n {
        let (a, b) = (poly[i], poly[(i + 1) % n]);
        let cap = if dist(a).abs() + dist(b).abs() < 0.001 {
            1.
        } else {
            0.
        };
        for (p, z) in [(a, -1.), (b, -1.), (b, 1.), (a, -1.), (b, 1.), (a, 1.)] {
            emit(p, z * 0.27, cap);
        }
        if i > 0 && i + 1 < n {
            for p in [poly[0], a, b] {
                emit(p, 0.27, 0.);
            }
            for p in [b, a, poly[0]] {
                emit(p, -0.27, 0.);
            }
        }
    }
    w / 4
}
#[wasm_bindgen]
pub struct Sim {
    particles: Vec<f32>,
    mesh: Vec<f32>,
    poses: Vec<f32>,
    next: usize,
    head: usize,
    rng: u32,
    bodies: RigidBodySet,
    colliders: ColliderSet,
    handles: Vec<RigidBodyHandle>,
    pipe: PhysicsPipeline,
    broad: BroadPhaseMultiSap,
    narrow: NarrowPhase,
    islands: IslandManager,
    joints: ImpulseJointSet,
    multi: MultibodyJointSet,
    ccd: CCDSolver,
}
#[wasm_bindgen]
impl Sim {
    #[wasm_bindgen(constructor)]
    pub fn new() -> Self {
        let mut bodies = RigidBodySet::new();
        let mut colliders = ColliderSet::new();
        let mut handles = vec![];
        colliders.insert(ColliderBuilder::cuboid(20., 0.1, 20.).translation(vector![4., -8.2, 0.]));
        for _ in 0..M {
            let h = bodies.insert(RigidBodyBuilder::dynamic().enabled(false));
            colliders.insert_with_parent(
                ColliderBuilder::cuboid(0.22, 0.22, 0.2).restitution(0.48),
                h,
                &mut bodies,
            );
            handles.push(h);
        }
        Self {
            particles: vec![0.; N * 6],
            mesh: vec![0.; M * 384],
            poses: vec![0.; M * 10],
            next: 0,
            head: 0,
            rng: 12345,
            bodies,
            colliders,
            handles,
            pipe: PhysicsPipeline::new(),
            broad: BroadPhaseMultiSap::new(),
            narrow: NarrowPhase::new(),
            islands: IslandManager::new(),
            joints: ImpulseJointSet::new(),
            multi: MultibodyJointSet::new(),
            ccd: CCDSolver::new(),
        }
    }
    pub fn mesh(&self) -> *const f32 {
        self.mesh.as_ptr()
    }
    pub fn particles(&self) -> *const f32 {
        self.particles.as_ptr()
    }
    pub fn poses(&self) -> *const f32 {
        self.poses.as_ptr()
    }
    fn rand(&mut self) -> f32 {
        self.rng = self.rng.wrapping_mul(1664525).wrapping_add(1013904223);
        (self.rng >> 8) as f32 / 16777216.
    }
    pub fn spray(&mut self, x: f32, y: f32, angle: f32, count: usize, kind: f32) {
        for _ in 0..count {
            let i = self.next;
            self.next = (i + 1) % N;
            let a = angle + (self.rand() - 0.5) * 4.8;
            let v = 1. + self.rand() * 7.;
            let life = 0.22 + self.rand() * 0.74;
            let b = &mut self.particles;
            b[i] = x;
            b[i + N] = y;
            b[i + 2 * N] = a.cos() * v;
            b[i + 3 * N] = a.sin() * v - 2.;
            b[i + 4 * N] = life;
            b[i + 5 * N] = kind;
        }
    }
    pub fn cut(&mut self, x: f32, y: f32, angle: f32, kind: f32) -> usize {
        let start = self.head;
        let (nx, ny) = (angle.sin(), angle.cos());
        let d = self.rand() * 0.22 - 0.11;
        for s in [-1., 1.] {
            let i = self.head;
            self.head = (i + 1) % M;
            let n = slice(&mut self.mesh[i * 384..], nx * s, ny * s, d * s);
            let b = &mut self.bodies[self.handles[i]];
            b.set_enabled(true);
            b.set_position(
                Isometry::translation(x + s * nx * 0.12, -y + s * ny * 0.12, 1.),
                true,
            );
            b.set_linvel(vector![s * nx * 3., s * ny * 3. + 3., 0.1], true);
            b.set_angvel(vector![s * ny * 5., -s * nx * 5., s * 2.], true);
            self.poses[i * 10 + 7..i * 10 + 10].copy_from_slice(&[1.6, n as f32, kind]);
        }
        start
    }
    pub fn tick(&mut self) {
        let dt = 1. / 60.;
        let b = &mut self.particles;
        #[cfg(target_arch = "wasm32")]
        unsafe {
            use std::arch::wasm32::*;
            let ptr = b.as_mut_ptr();
            for i in (0..N).step_by(4) {
                let p = |j: usize| ptr.add(i + j * N) as *mut v128;
                let get = |j| v128_load(p(j));
                for j in 0..2 {
                    v128_store(
                        p(j),
                        f32x4_add(get(j), f32x4_mul(get(j + 2), f32x4_splat(dt))),
                    );
                }
                v128_store(p(3), f32x4_add(get(3), f32x4_splat(dt * 17.)));
                v128_store(p(4), f32x4_sub(get(4), f32x4_splat(dt)));
            }
        }
        #[cfg(not(target_arch = "wasm32"))]
        for i in 0..N {
            b[i] += b[i + 2 * N] * dt;
            b[i + N] += b[i + 3 * N] * dt;
            b[i + 3 * N] += dt * 17.;
            b[i + 4 * N] -= dt;
        }
        if !self.poses.chunks_exact(10).any(|p| p[7] > 0.) {
            return;
        }
        self.pipe.step(
            &vector![0., -22., 0.],
            &IntegrationParameters::default(),
            &mut self.islands,
            &mut self.broad,
            &mut self.narrow,
            &mut self.bodies,
            &mut self.colliders,
            &mut self.joints,
            &mut self.multi,
            &mut self.ccd,
            None,
            &(),
            &(),
        );
        for (i, p) in self.poses.chunks_exact_mut(10).enumerate() {
            if p[7] <= 0. {
                continue;
            }
            let body = &mut self.bodies[self.handles[i]];
            p[7] -= dt;
            if p[7] <= 0. {
                body.set_enabled(false);
            }
            p[..3].copy_from_slice(body.translation().as_slice());
            p[3..7].copy_from_slice(body.rotation().coords.as_slice());
        }
    }
    pub fn jiggle(&self, t: f32) -> f32 {
        (t * 27.).sin() * (-t * 6.).exp()
    }
}
#[test]
fn caps() {
    for i in 0..64 {
        let a = i as f32 * 0.1;
        let mut b = [0.; 384];
        let n = slice(&mut b, a.sin(), a.cos(), 0.07);
        assert_eq!(b[..4 * n].chunks_exact(4).filter(|v| v[3] > 0.).count(), 6);
    }
    let mut world = Sim::new();
    world.cut(2., 3., 0., 2.);
    world.tick();
    assert!(world.poses[7] > 1.);
}
