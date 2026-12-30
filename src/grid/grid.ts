import { G, getWindow, Line, Rect, Text, withWindow } from "@svgdotjs/svg.js";
import { createSVGWindow } from "svgdom";
import { Direction } from "../primitives/direction.ts";
import { Point } from "../primitives/point.ts";

/**
 * Grid - A grid system for organizing cells in a drawing
 *
 * Grid uses the builder pattern for configuration and exposes its cells in
 * row-major order through cells().
 */

/**
 * Cell - Represents a single cell in a grid
 *
 * Each cell provides position and dimension information.
 */
export class Cell {
  private _row: number;
  private _col: number;
  private _x: number;
  private _y: number;
  private _width: number;
  private _height: number;
  private _grid: Grid;

  /**
   * Create a new Cell
   * @param row Row index (0-based)
   * @param col Column index (0-based)
   * @param x X coordinate of top-left corner
   * @param y Y coordinate of top-left corner
   * @param width Width of the cell
   * @param height Height of the cell
   * @param grid Grid that owns this cell
   */
  constructor(
    row: number,
    col: number,
    x: number,
    y: number,
    width: number,
    height: number,
    grid: Grid,
  ) {
    this._row = row;
    this._col = col;
    this._x = x;
    this._y = y;
    this._width = width;
    this._height = height;
    this._grid = grid;
  }

  /** Getters */
  get id(): string {
    return `${this._row}-${this._col}`;
  }

  get x(): number {
    return this._x;
  }

  get y(): number {
    return this._y;
  }

  get width(): number {
    return this._width;
  }

  get height(): number {
    return this._height;
  }

  /**
   * Get row index (0-based)
   */
  get row(): number {
    return this._row;
  }

  /**
   * Get column index (0-based)
   */
  get col(): number {
    return this._col;
  }

  get centerX(): number {
    return this._x + this._width / 2;
  }

  get centerY(): number {
    return this._y + this._height / 2;
  }

  getNeighbor(direction: Direction): Cell | undefined {
    switch (direction) {
      case Direction.Up:
        return this._grid.pickCell(this.row - 1, this.col);
      case Direction.Down:
        return this._grid.pickCell(this.row + 1, this.col);
      case Direction.Left:
        return this._grid.pickCell(this.row, this.col - 1);
      case Direction.Right:
        return this._grid.pickCell(this.row, this.col + 1);
      default:
        throw new Error(`Invalid direction: ${direction}`);
    }
  }

  /**
   * Convert cell to string representation
   */
  toString(): string {
    return `Cell(${this._row}, ${this._col}, x=${this._x}, y=${this._y}, w=${this._width}, h=${this._height})`;
  }
}

/**
 * Grid - A grid system for organizing content
 *
 * Grid uses the builder pattern and exposes its cells through cells().
 */
export class Grid {
  private _width: number;
  private _height: number;
  private _configuredHeight: number;
  private _paddingTop: number;
  private _paddingRight: number;
  private _paddingBottom: number;
  private _paddingLeft: number;
  private _nCols: number;
  private _nRows: number;
  private _cellsCache: Cell[] | undefined;

  /**
   * Create a new Grid with default settings
   */
  constructor() {
    this._width = 0;
    this._height = 0;
    this._configuredHeight = 0;
    this._paddingTop = 0;
    this._paddingRight = 0;
    this._paddingBottom = 0;
    this._paddingLeft = 0;
    this._nCols = 0;
    this._nRows = 0;
  }

  /**
   * Copy this grid's configuration onto a new Grid.
   *
   * The cells cache is not copied: cells of a copy are generated against the
   * copy, so their grid back-reference points to the copy.
   */
  private _copy(): Grid {
    const copy = new Grid();
    copy._width = this._width;
    copy._height = this._height;
    copy._configuredHeight = this._configuredHeight;
    copy._paddingTop = this._paddingTop;
    copy._paddingRight = this._paddingRight;
    copy._paddingBottom = this._paddingBottom;
    copy._paddingLeft = this._paddingLeft;
    copy._nCols = this._nCols;
    copy._nRows = this._nRows;
    return copy;
  }

  /**
   * Set the total grid dimensions
   * @param width Total width of the grid
   * @param height Total height of the grid
   */
  withSize(width: number, height: number): Grid {
    const copy = this._copy();
    copy._width = width;
    copy._height = height;
    copy._configuredHeight = height;
    return copy;
  }

  /**
   * Set the number of columns
   * @param nCols Number of columns
   */
  withCols(nCols: number): Grid {
    const copy = this._copy();
    copy._nCols = Math.max(0, Math.floor(nCols));
    return copy;
  }

  /**
   * Set the number of rows
   * @param nRows Number of rows
   */
  withRows(nRows: number): Grid {
    const copy = this._copy();
    copy._nRows = Math.max(0, Math.floor(nRows));
    return copy;
  }

  /**
   * Set padding on all sides
   * @param padding Padding size in user units
   */
  withPadding(padding: number): Grid {
    const copy = this._copy();
    copy._paddingTop = padding;
    copy._paddingRight = padding;
    copy._paddingBottom = padding;
    copy._paddingLeft = padding;
    return copy;
  }

  /**
   * Set top padding
   * @param top Top padding in user units
   */
  withPaddingTop(top: number): Grid {
    const copy = this._copy();
    copy._paddingTop = top;
    return copy;
  }

  /**
   * Set right padding
   * @param right Right padding in user units
   */
  withPaddingRight(right: number): Grid {
    const copy = this._copy();
    copy._paddingRight = right;
    return copy;
  }

  /**
   * Set bottom padding
   * @param bottom Bottom padding in user units
   */
  withPaddingBottom(bottom: number): Grid {
    const copy = this._copy();
    copy._paddingBottom = bottom;
    return copy;
  }

  /**
   * Set left padding
   * @param left Left padding in user units
   */
  withPaddingLeft(left: number): Grid {
    const copy = this._copy();
    copy._paddingLeft = left;
    return copy;
  }

  /**
   * Adjust height to make cells square. Use `withRectangularCells()` to go
   * back to the height set with `withSize()`.
   */
  withSquareCells(): Grid {
    const copy = this._copy();
    if (this._nCols > 0 && this._nRows > 0) {
      const hPadding = this._paddingLeft;
      const cellWidth = (this._width - (this._nCols + 1) * hPadding) /
        this._nCols;
      const vPadding = this._paddingTop;
      copy._height = this._nRows * cellWidth + (this._nRows + 1) * vPadding;
    }
    return copy;
  }

  /**
   * Keep the height set with `withSize()` and let cells be rectangular. This
   * is the default; it undoes a previous `withSquareCells()`.
   */
  withRectangularCells(): Grid {
    const copy = this._copy();
    copy._height = this._configuredHeight;
    return copy;
  }

  /**
   * Get the outer width of each grid cell (without padding)
   */
  get outerCellWidth(): number {
    if (this._nCols === 0) return 0;
    return this._width / this._nCols;
  }

  /**
   * Get the outer height of each grid cell (without padding)
   */
  get outerCellHeight(): number {
    if (this._nRows === 0) return 0;
    return this._height / this._nRows;
  }

  /**
   * Get the calculated inner width of each cell (with padding applied)
   */
  get cellWidth(): number {
    if (this._nCols === 0) return 0;
    return this.outerCellWidth - this._paddingLeft - this._paddingRight;
  }

  /**
   * Get the calculated inner height of each cell (with padding applied)
   */
  get cellHeight(): number {
    if (this._nRows === 0) return 0;
    return this.outerCellHeight - this._paddingTop - this._paddingBottom;
  }

  /**
   * Get the current width of the grid
   */
  get width(): number {
    return this._width;
  }

  /**
   * Get the current height of the grid
   */
  get height(): number {
    return this._height;
  }

  /**
   * Get the number of columns
   */
  get numCols(): number {
    return this._nCols;
  }

  /**
   * Get the number of rows
   */
  get numRows(): number {
    return this._nRows;
  }

  /**
   * Get all cells as an array
   */
  cells(): Cell[] {
    if (!this._cellsCache) {
      this._cellsCache = this._generateCells();
    }
    return this._cellsCache;
  }

  /**
   * Pick a cell by row and column
   */
  pickCell(row: number, col: number): Cell | undefined {
    if (
      row >= 0 &&
      row < this._nRows &&
      col >= 0 &&
      col < this._nCols
    ) {
      return this.cells()[row * this._nCols + col];
    }
    return undefined;
  }

  /**
   * Get all intersections of the grid lines as Points.
   *
   * Returns the points where the grid's dividing lines cross, including the
   * outer edges: (numCols + 1) * (numRows + 1) points. The points are sorted
   * in ascending order by y, then by x. Returns an empty array when the grid
   * has no rows or no columns.
   */
  intersections(): Point[] {
    if (this._nCols === 0 || this._nRows === 0) {
      return [];
    }
    const points: Point[] = [];
    const stepX = this.outerCellWidth;
    const stepY = this.outerCellHeight;
    for (let row = 0; row <= this._nRows; row++) {
      for (let col = 0; col <= this._nCols; col++) {
        points.push(new Point(col * stepX, row * stepY));
      }
    }
    return points;
  }

  _generateCells(): Cell[] {
    const cells: Cell[] = [];
    const outerCellWidth = this.outerCellWidth;
    const outerCellHeight = this.outerCellHeight;

    for (let row = 0; row < this._nRows; row++) {
      for (let col = 0; col < this._nCols; col++) {
        const x = col * outerCellWidth + this._paddingLeft;
        const y = row * outerCellHeight + this._paddingTop;
        const width = this.cellWidth;
        const height = this.cellHeight;
        cells.push(new Cell(row, col, x, y, width, height, this));
      }
    }
    return cells;
  }

  /**
   * Convert grid to string representation
   */
  toString(): string {
    return `Grid(${this._width}x${this._height}, ${this._nCols}cols x ${this._nRows}rows, padding=[${this._paddingTop},${this._paddingRight},${this._paddingBottom},${this._paddingLeft}])`;
  }

  /**
   * Convert grid to an SVG string for debug purposes
   */
  debug(options: GridDebugOptions = {}): string {
    if (getWindow()) return this.serializeDebug(options);
    return withWindow(createSVGWindow(), () => this.serializeDebug(options));
  }

  private serializeDebug(options: GridDebugOptions): string {
    const stroke = {
      color: "hsl(211, 70%, 70%)",
      width: 0.5,
      dasharray: "5 1",
    };

    const group = new G();
    const cellWidth = this.cellWidth;
    const cellHeight = this.cellHeight;

    // Draw grid lines at equal divisions of the total width/height, ignoring padding
    for (let i = 0; i < this._nCols; i++) {
      const x = (this._width / this._nCols) * i;
      group.add(new Line().plot(x, 0, x, this._height).stroke(stroke));
    }
    group.add(
      new Line().plot(this._width, 0, this._width, this._height).stroke(stroke),
    );

    for (let i = 0; i < this._nRows; i++) {
      const y = (this._height / this._nRows) * i;
      group.add(new Line().plot(0, y, this._width, y).stroke(stroke));
    }
    group.add(
      new Line().plot(0, this._height, this._width, this._height).stroke(
        stroke,
      ),
    );

    if (options.innerSpace) {
      // Draw cells at their actual positions with padding applied
      this.cells().forEach((cell) => {
        const rect = new Rect()
          .size(cellWidth, cellHeight)
          .move(cell.x, cell.y);
        rect.fill("hsl(211, 70%, 90%)");
        group.add(rect);
      });
    }

    if (options.numbering) {
      const fontSize = Math.min(cellWidth, cellHeight) / 4;
      const offset = fontSize;
      const color = "hsl(211, 70%, 100%)";
      for (let i = 0; i < this._nRows; i++) {
        const y = (this._height / this._nRows) * i + offset;
        for (let j = 0; j < this._nCols; j++) {
          const x = (this._width / this._nCols) * j + offset;
          const text = `${i},${j}`;
          group.add(new Text().text(text).move(x, y)).stroke("none").fill(color)
            .font({ size: fontSize });
        }
      }
    }

    return group.svg();
  }
}

interface GridDebugOptions {
  innerSpace?: boolean;
  numbering?: boolean;
}
