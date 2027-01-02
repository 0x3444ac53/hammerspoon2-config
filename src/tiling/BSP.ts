import { clamp } from "../utils/mathShortcuts";
import type { Edge } from "../utils/tiling";

type Tree<T> = Node<T> | null;

type Leaf<T> = {
  value: T;
  type: "Leaf";
};

type Branch<T> = {
  vertical: boolean;
  ratio: number;
  children: readonly [Node<T>, Node<T>];
  type: "Branch";
};

type Node<T> = Branch<T> | Leaf<T>;
function insert<T>(tree: Tree<T>, value: T): Node<T> {
  const leaf: Leaf<T> = { type: "Leaf", value };

  if (!tree) return leaf;

  return {
    type: "Branch",
    vertical: true,
    ratio: 0.5,
    children: [leaf, tree],
  };
}

export function rebase<T>(
  node: Node<T>,
  oldTile: Tile,
  newTile: Tile,
): Node<T> {
  if (node.type === "Leaf") return node;
  const position = boundaryPosition(oldTile, node.vertical, node.ratio);
  const r_prime = ratioAtPosition(newTile, node.vertical, position);
  const oldTiles = splitTile(oldTile, node.vertical, node.ratio);
  const newTiles = splitTile(newTile, node.vertical, r_prime);

  return {
    ...node,
    ratio: r_prime,
    children: node.children.map((child, i) =>
      rebase(child, oldTiles[i], newTiles[i]),
    ) as [Node<T>, Node<T>],
  };
}

export const boundaryPosition = (
  [x, y, w, h]: Tile,
  vertical: boolean,
  ratio: number,
): number => (vertical ? x + w * ratio : y + h * ratio);
export const ratioAtPosition = (
  [x, y, w, h]: Tile,
  vertical: boolean,
  position: number,
): number => (vertical ? (position - x) / w : (position - y) / h);

export function values<T>(tree: Tree<T>): T[] {
  if (!tree) return [];
  if (tree.type === "Leaf") return [tree.value];

  return tree.children.flatMap(values);
}

export function toggleSplit<T>(tree: Tree<T>, value: T): Tree<T> {
  const path = findPath(tree, value);
  if (!path || path.length === 0) return tree;
  const { branch } = path[path.length - 1];
  return replaceAtPath(path.slice(0, -1), {
    ...branch,
    vertical: !branch.vertical,
  });
}
export function insertAt<T>(
  tree: Node<T>,
  target: T,
  value: T,
  vertical: boolean = true,
): Node<T> {
  if (tree.type === "Leaf") {
    if (tree.value !== target) return tree;
    return {
      type: "Branch",
      vertical,
      ratio: 0.5,
      children: [{ type: "Leaf", value }, tree],
    };
  }
  return {
    ...tree,
    children: [
      insertAt(tree.children[0], target, value, !tree.vertical),
      insertAt(tree.children[1], target, value, !tree.vertical),
    ],
  };
}

function swapNodes<T>(node: Node<T>, a: T, b: T): Node<T> {
  if (node.type === "Leaf") {
    if (node.value === a) return { value: b, type: "Leaf" };
    if (node.value === b) return { value: a, type: "Leaf" };
    return node;
  }
  return {
    ...node,
    children: node.children.map((child) => swapNodes(child, a, b)) as [
      Node<T>,
      Node<T>,
    ],
  };
}

export function swap<T>(tree: Tree<T>, a: T, b: T): Tree<T> {
  if (!tree || a === b) return tree;
  if (!contains(tree, a) || !contains(tree, b)) return tree;

  return swapNodes(tree, a, b);
}

export function contains<T>(tree: Tree<T>, value: T): boolean {
  if (!tree) return false;

  if (tree.type === "Leaf") {
    return tree.value === value;
  }

  return tree.children.some((child) => contains(child, value));
}

export const adjustRatio = (
  ratio: number,
  delta: number,
  size: number,
): number => clamp(ratio + delta / size, 0.1, 0.9);

function remove<T>(tree: Tree<T>, value: T): Tree<T> {
  if (!tree) return null;
  if (tree.type === "Leaf") {
    if (tree.value === value) return null;
    return tree;
  }
  const first = remove(tree.children[0], value);
  const second = remove(tree.children[1], value);
  return first && second
    ? { ...tree, children: [first, second] }
    : (first ?? second);
}

type Tile = [number, number, number, number];

type Placement<T> = {
  tile: Tile;
  value: T;
};
function splitTile(tile: Tile, vertical: boolean, ratio: number): [Tile, Tile] {
  const [x, y, w, h] = tile;
  if (vertical) {
    const w1 = w * ratio;
    return [
      [x, y, w1, h],
      [x + w1, y, w - w1, h],
    ];
  }
  const h1 = h * ratio;
  return [
    [x, y, w, h1],
    [x, y + h1, w, h - h1],
  ];
}
function layout<T>(tree: Tree<T>, tile: Tile): Placement<T>[] {
  if (!tree) return [];
  if (tree.type === "Leaf") return [{ value: tree.value, tile }];
  return splitTile(tile, tree.vertical, tree.ratio).flatMap(
    (lo, i) => layout(tree.children[i], lo)
  )
}

export type PathStep<T> = {
  branch: Branch<T>;
  child: 0 | 1;
};

export const replaceAtPath = <T>(
  path: readonly PathStep<T>[],
  replacement: Node<T>,
): Node<T> =>
  path.reduceRight(
    (node, { branch, child }) => ({
      ...branch,
      children:
        child === 0 ? [node, branch.children[1]] : [branch.children[0], node],
    }),
    replacement,
  );

export function resize<T>(
  tree: Tree<T>,
  value: T,
  edge: Edge,
  delta: number,
): Tree<T> {
  const path = findPath(tree, value);
  if (!path) return tree;
  const boundary = findBoundary(path, edge);
  if (!boundary) return tree;
  const { branch, index } = boundary;
  const branchPath = path.slice(0, index);
  const branchTile = tileAtPath(branchPath);
  const [, , w, h] = branchTile;
  const ratio = adjustRatio(branch.ratio, delta, branch.vertical ? w : h);
  const oldTiles = splitTile(branchTile, branch.vertical, branch.ratio);
  const newTiles = splitTile(branchTile, branch.vertical, ratio);
  return replaceAtPath(branchPath, {
    ...branch,
    ratio,
    children: branch.children.map((child, i) =>
      rebase(child, oldTiles[i], newTiles[i]),
    ) as [Node<T>, Node<T>],
  });
}
export const tileAtPath = <T>(
  path: readonly PathStep<T>[],
  tile: Tile = [0, 0, 1, 1],
): Tile =>
  path.reduce(
    (acc, { branch: { vertical, ratio }, child }) =>
      splitTile(acc, vertical, ratio)[child],
    tile,
  );

export function findPath<T>(tree: Tree<T>, value: T): PathStep<T>[] | null {
  if (!tree) return null;
  if (tree.type === "Leaf") {
    return tree.value === value ? [] : null;
  }
  const searchChild = (child: 0 | 1): PathStep<T>[] | null => {
    const path = findPath(tree.children[child], value);
    if (!path) return null;
    return [{ branch: tree, child }, ...path];
  };
  return searchChild(0) ?? searchChild(1);
}

export function findBoundary<T>(
  path: readonly PathStep<T>[],
  edge: Edge,
): (PathStep<T> & { index: number }) | undefined {
  const targetVertical = edge === "left" || edge === "right";
  const targetChild = edge === "left" || edge === "top" ? 1 : 0;
  const index = path.findLastIndex(
    ({ branch, child }) =>
      branch.vertical === targetVertical && child === targetChild,
  );
  return index === -1 ? undefined : { index, ...path[index] };
}
export function hitTest<T>(
  placements: readonly Placement<T>[],
  x: number,
  y: number,
): Placement<T> | undefined {
  return placements.find(
    ({ tile: [tx, ty, w, h] }) =>
      tx <= x && x < tx + w && ty <= y && y < ty + h,
  );
}

export type { Branch, Leaf, Node, Placement, Tile, Tree };

export { insert, layout, remove, splitTile };
