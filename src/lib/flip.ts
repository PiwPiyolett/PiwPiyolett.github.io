/*
 * 2D FLIP fluid (Fluid-Implicit-Particle), after Matthias Müller's "Ten Minute Physics" FLIP.
 *
 * Particles carry the water; a MAC grid enforces incompressibility:
 *   1. integrate particles (gravity)          4. particle → grid velocity transfer
 *   2. push overlapping particles apart       5. pressure solve (Gauss–Seidel, over-relaxed,
 *   3. clamp to the tank walls                   with drift compensation for packed cells)
 *                                             6. grid → particle transfer (PIC/FLIP blend)
 *
 * Units are arbitrary "sim units", y points up. Grid index = i * fNumY + j.
 */
const FLUID = 0;
const AIR = 1;
const SOLID = 2;

const clamp = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x);

export class FlipFluid {
  readonly density: number;
  readonly fNumX: number;
  readonly fNumY: number;
  readonly h: number;
  readonly fInvSpacing: number;
  readonly fNumCells: number;

  u: Float32Array;
  v: Float32Array;
  du: Float32Array;
  dv: Float32Array;
  prevU: Float32Array;
  prevV: Float32Array;
  p: Float32Array;
  s: Float32Array;
  cellType: Int32Array;

  readonly maxParticles: number;
  particlePos: Float32Array;
  particleVel: Float32Array;
  particleDensity: Float32Array;
  particleRestDensity = 0;
  readonly particleRadius: number;
  numParticles = 0;

  readonly pInvSpacing: number;
  readonly pNumX: number;
  readonly pNumY: number;
  readonly pNumCells: number;
  numCellParticles: Int32Array;
  firstCellParticle: Int32Array;
  cellParticleIds: Int32Array;

  constructor(density: number, width: number, height: number, spacing: number, particleRadius: number, maxParticles: number) {
    this.density = density;
    this.fNumX = Math.floor(width / spacing) + 1;
    this.fNumY = Math.floor(height / spacing) + 1;
    this.h = Math.max(width / this.fNumX, height / this.fNumY);
    this.fInvSpacing = 1 / this.h;
    this.fNumCells = this.fNumX * this.fNumY;

    const n = this.fNumCells;
    this.u = new Float32Array(n);
    this.v = new Float32Array(n);
    this.du = new Float32Array(n);
    this.dv = new Float32Array(n);
    this.prevU = new Float32Array(n);
    this.prevV = new Float32Array(n);
    this.p = new Float32Array(n);
    this.s = new Float32Array(n);
    this.cellType = new Int32Array(n);
    this.particleDensity = new Float32Array(n);

    this.maxParticles = maxParticles;
    this.particlePos = new Float32Array(2 * maxParticles);
    this.particleVel = new Float32Array(2 * maxParticles);
    this.particleRadius = particleRadius;

    this.pInvSpacing = 1 / (2.2 * particleRadius);
    this.pNumX = Math.floor(width * this.pInvSpacing) + 1;
    this.pNumY = Math.floor(height * this.pInvSpacing) + 1;
    this.pNumCells = this.pNumX * this.pNumY;
    this.numCellParticles = new Int32Array(this.pNumCells);
    this.firstCellParticle = new Int32Array(this.pNumCells + 1);
    this.cellParticleIds = new Int32Array(maxParticles);

    // tank: solid left, right and bottom; open top (particles are still clamped below the lid)
    const ny = this.fNumY;
    for (let i = 0; i < this.fNumX; i++) {
      for (let j = 0; j < ny; j++) {
        this.s[i * ny + j] = i === 0 || i === this.fNumX - 1 || j === 0 ? 0 : 1;
      }
    }
  }

  addParticle(x: number, y: number, vx = 0, vy = 0) {
    if (this.numParticles >= this.maxParticles) return false;
    const i = this.numParticles++;
    this.particlePos[2 * i] = x;
    this.particlePos[2 * i + 1] = y;
    this.particleVel[2 * i] = vx;
    this.particleVel[2 * i + 1] = vy;
    return true;
  }

  private integrateParticles(dt: number, gx: number, gy: number) {
    for (let i = 0; i < this.numParticles; i++) {
      this.particleVel[2 * i] += dt * gx;
      this.particleVel[2 * i + 1] += dt * gy;
      this.particlePos[2 * i] += this.particleVel[2 * i] * dt;
      this.particlePos[2 * i + 1] += this.particleVel[2 * i + 1] * dt;
    }
  }

  private pushParticlesApart(numIters: number) {
    const { pInvSpacing, pNumX, pNumY, numCellParticles, firstCellParticle, cellParticleIds, particlePos: pos } = this;
    numCellParticles.fill(0);
    for (let i = 0; i < this.numParticles; i++) {
      const xi = clamp(Math.floor(pos[2 * i] * pInvSpacing), 0, pNumX - 1);
      const yi = clamp(Math.floor(pos[2 * i + 1] * pInvSpacing), 0, pNumY - 1);
      numCellParticles[xi * pNumY + yi]++;
    }
    let first = 0;
    for (let i = 0; i < this.pNumCells; i++) {
      first += numCellParticles[i];
      firstCellParticle[i] = first;
    }
    firstCellParticle[this.pNumCells] = first;
    for (let i = 0; i < this.numParticles; i++) {
      const xi = clamp(Math.floor(pos[2 * i] * pInvSpacing), 0, pNumX - 1);
      const yi = clamp(Math.floor(pos[2 * i + 1] * pInvSpacing), 0, pNumY - 1);
      const c = xi * pNumY + yi;
      firstCellParticle[c]--;
      cellParticleIds[firstCellParticle[c]] = i;
    }

    const minDist = 2 * this.particleRadius;
    const minDist2 = minDist * minDist;
    for (let iter = 0; iter < numIters; iter++) {
      for (let i = 0; i < this.numParticles; i++) {
        const px = pos[2 * i];
        const py = pos[2 * i + 1];
        const pxi = Math.floor(px * pInvSpacing);
        const pyi = Math.floor(py * pInvSpacing);
        const x0 = Math.max(pxi - 1, 0);
        const y0 = Math.max(pyi - 1, 0);
        const x1 = Math.min(pxi + 1, pNumX - 1);
        const y1 = Math.min(pyi + 1, pNumY - 1);
        for (let xi = x0; xi <= x1; xi++) {
          for (let yi = y0; yi <= y1; yi++) {
            const c = xi * pNumY + yi;
            const last = firstCellParticle[c + 1];
            for (let j = firstCellParticle[c]; j < last; j++) {
              const id = cellParticleIds[j];
              if (id === i) continue;
              let dx = pos[2 * id] - px;
              let dy = pos[2 * id + 1] - py;
              const d2 = dx * dx + dy * dy;
              if (d2 > minDist2 || d2 === 0) continue;
              const d = Math.sqrt(d2);
              const s = (0.5 * (minDist - d)) / d;
              dx *= s;
              dy *= s;
              pos[2 * i] -= dx;
              pos[2 * i + 1] -= dy;
              pos[2 * id] += dx;
              pos[2 * id + 1] += dy;
            }
          }
        }
      }
    }
  }

  private handleParticleCollisions() {
    const h = 1 / this.fInvSpacing;
    const r = this.particleRadius;
    const minX = h + r;
    const maxX = (this.fNumX - 1) * h - r;
    const minY = h + r;
    const maxY = (this.fNumY - 1) * h - r;
    const pos = this.particlePos;
    const vel = this.particleVel;
    for (let i = 0; i < this.numParticles; i++) {
      let x = pos[2 * i];
      let y = pos[2 * i + 1];
      if (x < minX) {
        x = minX;
        vel[2 * i] = 0;
      }
      if (x > maxX) {
        x = maxX;
        vel[2 * i] = 0;
      }
      if (y < minY) {
        y = minY;
        vel[2 * i + 1] = 0;
      }
      if (y > maxY) {
        y = maxY;
        vel[2 * i + 1] = 0;
      }
      pos[2 * i] = x;
      pos[2 * i + 1] = y;
    }
  }

  private updateParticleDensity() {
    const n = this.fNumY;
    const h = this.h;
    const h1 = this.fInvSpacing;
    const h2 = 0.5 * h;
    const d = this.particleDensity;
    d.fill(0);
    for (let i = 0; i < this.numParticles; i++) {
      const x = clamp(this.particlePos[2 * i], h, (this.fNumX - 1) * h);
      const y = clamp(this.particlePos[2 * i + 1], h, (this.fNumY - 1) * h);
      const x0 = Math.floor((x - h2) * h1);
      const tx = (x - h2 - x0 * h) * h1;
      const x1 = Math.min(x0 + 1, this.fNumX - 2);
      const y0 = Math.floor((y - h2) * h1);
      const ty = (y - h2 - y0 * h) * h1;
      const y1 = Math.min(y0 + 1, this.fNumY - 2);
      const sx = 1 - tx;
      const sy = 1 - ty;
      if (x0 < this.fNumX && y0 < this.fNumY) d[x0 * n + y0] += sx * sy;
      if (x1 < this.fNumX && y0 < this.fNumY) d[x1 * n + y0] += tx * sy;
      if (x1 < this.fNumX && y1 < this.fNumY) d[x1 * n + y1] += tx * ty;
      if (x0 < this.fNumX && y1 < this.fNumY) d[x0 * n + y1] += sx * ty;
    }
  }

  private transferVelocities(toGrid: boolean, flipRatio: number) {
    const n = this.fNumY;
    const h = this.h;
    const h1 = this.fInvSpacing;
    const h2 = 0.5 * h;

    if (toGrid) {
      this.prevU.set(this.u);
      this.prevV.set(this.v);
      this.du.fill(0);
      this.dv.fill(0);
      this.u.fill(0);
      this.v.fill(0);
      for (let i = 0; i < this.fNumCells; i++) this.cellType[i] = this.s[i] === 0 ? SOLID : AIR;
      for (let i = 0; i < this.numParticles; i++) {
        const xi = clamp(Math.floor(this.particlePos[2 * i] * h1), 0, this.fNumX - 1);
        const yi = clamp(Math.floor(this.particlePos[2 * i + 1] * h1), 0, this.fNumY - 1);
        const c = xi * n + yi;
        if (this.cellType[c] === AIR) this.cellType[c] = FLUID;
      }
    }

    for (let component = 0; component < 2; component++) {
      const dx = component === 0 ? 0 : h2;
      const dy = component === 0 ? h2 : 0;
      const f = component === 0 ? this.u : this.v;
      const prevF = component === 0 ? this.prevU : this.prevV;
      const d = component === 0 ? this.du : this.dv;

      for (let i = 0; i < this.numParticles; i++) {
        const x = clamp(this.particlePos[2 * i], h, (this.fNumX - 1) * h);
        const y = clamp(this.particlePos[2 * i + 1], h, (this.fNumY - 1) * h);
        const x0 = Math.min(Math.floor((x - dx) * h1), this.fNumX - 2);
        const tx = (x - dx - x0 * h) * h1;
        const x1 = Math.min(x0 + 1, this.fNumX - 2);
        const y0 = Math.min(Math.floor((y - dy) * h1), this.fNumY - 2);
        const ty = (y - dy - y0 * h) * h1;
        const y1 = Math.min(y0 + 1, this.fNumY - 2);
        const sx = 1 - tx;
        const sy = 1 - ty;
        const d0 = sx * sy;
        const d1 = tx * sy;
        const d2 = tx * ty;
        const d3 = sx * ty;
        const nr0 = x0 * n + y0;
        const nr1 = x1 * n + y0;
        const nr2 = x1 * n + y1;
        const nr3 = x0 * n + y1;

        if (toGrid) {
          const pv = this.particleVel[2 * i + component];
          f[nr0] += pv * d0;
          d[nr0] += d0;
          f[nr1] += pv * d1;
          d[nr1] += d1;
          f[nr2] += pv * d2;
          d[nr2] += d2;
          f[nr3] += pv * d3;
          d[nr3] += d3;
        } else {
          const offset = component === 0 ? n : 1;
          const ct = this.cellType;
          const valid0 = ct[nr0] !== AIR || ct[nr0 - offset] !== AIR ? 1 : 0;
          const valid1 = ct[nr1] !== AIR || ct[nr1 - offset] !== AIR ? 1 : 0;
          const valid2 = ct[nr2] !== AIR || ct[nr2 - offset] !== AIR ? 1 : 0;
          const valid3 = ct[nr3] !== AIR || ct[nr3 - offset] !== AIR ? 1 : 0;
          const v = this.particleVel[2 * i + component];
          const dsum = valid0 * d0 + valid1 * d1 + valid2 * d2 + valid3 * d3;
          if (dsum > 0) {
            const picV = (valid0 * d0 * f[nr0] + valid1 * d1 * f[nr1] + valid2 * d2 * f[nr2] + valid3 * d3 * f[nr3]) / dsum;
            const corr =
              (valid0 * d0 * (f[nr0] - prevF[nr0]) +
                valid1 * d1 * (f[nr1] - prevF[nr1]) +
                valid2 * d2 * (f[nr2] - prevF[nr2]) +
                valid3 * d3 * (f[nr3] - prevF[nr3])) /
              dsum;
            const flipV = v + corr;
            this.particleVel[2 * i + component] = (1 - flipRatio) * picV + flipRatio * flipV;
          }
        }
      }

      if (toGrid) {
        for (let i = 0; i < f.length; i++) if (d[i] > 0) f[i] /= d[i];
        // restore velocities on solid faces
        for (let i = 0; i < this.fNumX; i++) {
          for (let j = 0; j < this.fNumY; j++) {
            const solid = this.cellType[i * n + j] === SOLID;
            if (solid || (i > 0 && this.cellType[(i - 1) * n + j] === SOLID)) this.u[i * n + j] = this.prevU[i * n + j];
            if (solid || (j > 0 && this.cellType[i * n + j - 1] === SOLID)) this.v[i * n + j] = this.prevV[i * n + j];
          }
        }
      }
    }
  }

  private solveIncompressibility(numIters: number, dt: number, overRelaxation: number, compensateDrift: boolean) {
    this.p.fill(0);
    this.prevU.set(this.u);
    this.prevV.set(this.v);
    const n = this.fNumY;
    const cp = (this.density * this.h) / dt;
    for (let iter = 0; iter < numIters; iter++) {
      for (let i = 1; i < this.fNumX - 1; i++) {
        for (let j = 1; j < this.fNumY - 1; j++) {
          const center = i * n + j;
          if (this.cellType[center] !== FLUID) continue;
          const left = (i - 1) * n + j;
          const right = (i + 1) * n + j;
          const bottom = i * n + j - 1;
          const top = i * n + j + 1;
          const sx0 = this.s[left];
          const sx1 = this.s[right];
          const sy0 = this.s[bottom];
          const sy1 = this.s[top];
          const sum = sx0 + sx1 + sy0 + sy1;
          if (sum === 0) continue;
          let div = this.u[right] - this.u[center] + this.v[top] - this.v[center];
          if (this.particleRestDensity > 0 && compensateDrift) {
            const compression = this.particleDensity[center] - this.particleRestDensity;
            if (compression > 0) div -= compression;
          }
          const pp = (-div / sum) * overRelaxation;
          this.p[center] += cp * pp;
          this.u[center] -= sx0 * pp;
          this.u[right] += sx1 * pp;
          this.v[center] -= sy0 * pp;
          this.v[top] += sy1 * pp;
        }
      }
    }
  }

  /** Nudge particles inside a circle towards a velocity (cursor stirring). */
  stir(x: number, y: number, radius: number, vx: number, vy: number, strength: number) {
    const r2 = radius * radius;
    for (let i = 0; i < this.numParticles; i++) {
      const dx = this.particlePos[2 * i] - x;
      const dy = this.particlePos[2 * i + 1] - y;
      const d2 = dx * dx + dy * dy;
      if (d2 > r2) continue;
      const k = strength * (1 - Math.sqrt(d2) / radius);
      this.particleVel[2 * i] += (vx - this.particleVel[2 * i]) * k;
      this.particleVel[2 * i + 1] += (vy - this.particleVel[2 * i + 1]) * k;
    }
  }

  simulate(
    dt: number,
    gx: number,
    gy: number,
    { flipRatio = 0.9, pressureIters = 40, particleIters = 2, overRelaxation = 1.9, compensateDrift = true } = {},
  ) {
    this.integrateParticles(dt, gx, gy);
    this.pushParticlesApart(particleIters);
    this.handleParticleCollisions();
    this.transferVelocities(true, flipRatio);
    this.updateParticleDensity();
    this.solveIncompressibility(pressureIters, dt, overRelaxation, compensateDrift);
    this.transferVelocities(false, flipRatio);
  }
}
