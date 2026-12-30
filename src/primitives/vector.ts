interface VectorDebugOptions {
  color?: string;
  strokeWidth?: number;
  markerSize?: number;
}

/**
 * Vector - Geometric primitive for vector mathematics.
 *
 * Part of the Primitives module, this class represents a 2D vector with x and y
 * components. Provides operations like distance calculation, scaling, normalization,
 * and lerping.
 */
export class Vector {
  private _x: number;
  private _y: number;

  constructor(x: number, y: number) {
    this._x = x;
    this._y = y;
  }

  get x(): number {
    return this._x;
  }
  set x(value: number) {
    this._x = value;
  }

  get y(): number {
    return this._y;
  }
  set y(value: number) {
    this._y = value;
  }

  /**
   * Euclidean length (magnitude) of this vector.
   * Calculated using Math.hypot which is numerically stable.
   *
   * @example
   * const v = new Vector(3, 4);
   * console.log(v.length); // 5
   */
  get length(): number {
    return Math.hypot(this.x, this.y);
  }

  /**
   * Angle of this vector in radians.
   * Calculated using Math.atan2 which gives the angle in the correct quadrant.
   *
   * @example
   * const v = new Vector(1, 1);
   * console.log(v.angle); // ~0.785 (π/4 radians)
   * const v = new Vector(-1, -1);
   * console.log(v.angle); // ~-2.356 (5π/4 radians)
   */
  get angle(): number {
    return Math.atan2(this.y, this.x);
  }

  /**
   * Returns a unit vector in the same direction as this vector.
   * A unit vector has a length of 1.
   *
   * @throws Error if this is the zero vector (0, 0)
   * @example
   * const v = new Vector(3, 4);
   * const unit = v.normalized; // Vector(0.6, 0.8)
   */
  get normalized(): Vector {
    const len = this.length;
    if (len === 0) {
      throw new Error("Cannot normalize the zero vector");
    }
    return new Vector(this.x / len, this.y / len);
  }

  /**
   * Returns a new vector scaled by the given factor.
   * Multiplies both x and y components by the scale factor.
   *
   * @param s - The scale factor
   * @example
   * const v = new Vector(1, 2);
   * const scaled = v.scale(3); // Vector(3, 6)
   */
  scale(s: number): Vector {
    return new Vector(this.x * s, this.y * s);
  }

  /**
   * Returns a new vector pointing in the opposite direction, with the same length.
   * Equivalent to scaling by -1.
   *
   * @example
   * const v = new Vector(3, 4);
   * const neg = v.negate(); // Vector(-3, -4)
   */
  negate(): Vector {
    return new Vector(-this.x, -this.y);
  }

  /**
   * Returns a new vector rotated by the given angle in radians.
   * The rotation is counterclockwise (standard mathematical convention).
   * The length of the vector is preserved by rotation.
   *
   * @param angle - The rotation angle in radians
   * @returns A new Vector rotated by the specified angle
   *
   * @example
   * const v = new Vector(1, 0);
   * const rotated90 = v.rotate(Math.PI / 2); // Vector(0, 1)
   * const rotated180 = v.rotate(Math.PI); // Vector(-1, 0)
   */
  rotate(angle: number): Vector {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    return new Vector(this.x * cos - this.y * sin, this.x * sin + this.y * cos);
  }

  /**
   * Returns a new vector that is the sum of this vector and another vector.
   *
   * @param otherVec - The vector to add
   * @returns A new Vector with the summed components
   *
   * @example
   * const v = new Vector(1, 2);
   * const sum = v.add(new Vector(3, 4)); // Vector(4, 6)
   */
  add(otherVec: Vector): Vector {
    return new Vector(this.x + otherVec.x, this.y + otherVec.y);
  }

  static lerp(a: Vector, b: Vector, t: number): Vector {
    return new Vector(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
  }

  dist(otherVec: Vector): number {
    return Math.sqrt(
      Math.pow(this.x - otherVec.x, 2) + Math.pow(this.y - otherVec.y, 2),
    );
  }

  distX(otherVec: Vector): number {
    return Math.abs(this.x - otherVec.x);
  }

  distY(otherVec: Vector): number {
    return Math.abs(this.y - otherVec.y);
  }

  /**
   * Present the vector as an arrow in SVG for debug purposes
   */
  debug(
    { color = "red", strokeWidth = 1, markerSize = 3 }: VectorDebugOptions = {},
  ): string {
    const angle = Math.atan2(this.y, this.x);
    const arrowCorners: [number, number][] = [
      [
        this.x - markerSize * Math.cos(angle - Math.PI / 6),
        this.y - markerSize * Math.sin(angle - Math.PI / 6),
      ],
      [this.x, this.y],
      [
        this.x - markerSize * Math.cos(angle + Math.PI / 6),
        this.y - markerSize * Math.sin(angle + Math.PI / 6),
      ],
    ];
    return `<g class="debug-vector" stroke="${color}" stroke-width="${strokeWidth}" fill="none"><line x1="0" y1="0" x2="${this.x}" y2="${this.y}" />
      <path d="M ${arrowCorners.map(([x, y]) => `${x},${y}`).join(" L ")}" />
      <circle cx="0" cy="0" r="${markerSize}" stroke="none" fill="${color}" />
    </g>`;
  }

  /**
   * Returns a string representation of this vector in the format "↗(x, y)".
   */
  toString(): string {
    return `↗(${this.x}, ${this.y})`;
  }
}
