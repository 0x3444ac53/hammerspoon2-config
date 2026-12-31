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
export function values<T>(tree: Tree<T>): T[] {
  if (!tree) return [];
  if (tree.type === "Leaf") return [tree.value];

  return tree.children.flatMap(values);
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

export function contains<T>(
  tree: Tree<T>,
  value: T,
): boolean {
  if (!tree) return false;

  if (tree.type === "Leaf") {
    return tree.value === value;
  }

  return tree.children.some(child => contains(child, value));
}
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
  const [first, second] = splitTile(tile, tree.vertical, tree.ratio);
  return [
    ...layout(tree.children[0], first),
    ...layout(tree.children[1], second),
  ];
}

export type { Tree, Leaf, Branch, Node, Tile, Placement };

export { insert, remove, splitTile, layout };
