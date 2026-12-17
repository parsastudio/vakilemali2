import type { CommentTreeNode, PublicCommentDto } from '~/domain/comment';
import type { AdminCommentItemDto, AdminCommentTreeNode } from '~/domain/commentAdmin';
import type { TermPublicDto } from '~/domain/term';

export type TermTreeItem<T extends TermPublicDto = TermPublicDto> = T & {
  depth: number;
  children: TermTreeItem<T>[];
};

function buildParentChildTree<T extends { id: number; parentId: number | null }, R>(
  items: readonly T[],
  createNode: (item: T) => R,
  getChildren: (node: R) => R[],
  options: { reverseRoots?: boolean; checkCycle?: boolean } = {},
): R[] {
  const map = new Map<number, R>();
  const roots: R[] = [];

  for (const item of items) {
    map.set(item.id, createNode(item));
  }

  for (const item of items) {
    const node = map.get(item.id);
    if (!node) continue;

    if (item.parentId !== null && item.parentId !== item.id) {
      const parent = map.get(item.parentId);
      if (
        parent &&
        (!options.checkCycle || !wouldCreateTermCycle(items, item.id, item.parentId))
      ) {
        getChildren(parent).push(node);
        continue;
      }
    }
    roots.push(node);
  }

  return options.reverseRoots ? roots.reverse() : roots;
}

export function buildCommentTree(flatComments: readonly PublicCommentDto[]): CommentTreeNode[] {
  return buildParentChildTree<PublicCommentDto, CommentTreeNode>(
    flatComments,
    (comment) => ({ ...comment, replies: [] }),
    (node) => node.replies,
    { reverseRoots: true },
  );
}

export function buildAdminCommentTree(
  flatComments: readonly AdminCommentItemDto[],
): AdminCommentTreeNode[] {
  return buildParentChildTree<AdminCommentItemDto, AdminCommentTreeNode>(
    flatComments,
    (comment) => ({ ...comment, children: [] }),
    (node) => node.children,
  );
}

export function flattenAdminCommentTreeIds(nodes: readonly AdminCommentTreeNode[]): number[] {
  const orderedIds: number[] = [];
  for (const node of nodes) {
    orderedIds.push(node.id);
    if (node.children.length > 0) {
      orderedIds.push(...flattenAdminCommentTreeIds(node.children));
    }
  }
  return orderedIds;
}

export function buildTermTree<T extends TermPublicDto>(flatTerms: readonly T[]): TermTreeItem<T>[] {
  const roots = buildParentChildTree<T, TermTreeItem<T>>(
    flatTerms,
    (term) => ({ ...term, depth: 0, children: [] }),
    (node) => node.children,
    { checkCycle: true },
  );

  function assignDepth(nodes: TermTreeItem<T>[], depth: number): void {
    for (const node of nodes) {
      node.depth = depth;
      assignDepth(node.children, depth + 1);
    }
  }

  assignDepth(roots, 0);
  return roots;
}

export function flattenTermTree<T extends TermPublicDto>(
  nodes: readonly TermTreeItem<T>[],
): TermTreeItem<T>[] {
  const result: TermTreeItem<T>[] = [];
  for (const node of nodes) {
    result.push(node);
    if (node.children.length > 0) {
      result.push(...flattenTermTree(node.children));
    }
  }
  return result;
}

export function wouldCreateTermCycle(
  terms: ReadonlyArray<{ id: number; parentId: number | null }>,
  termId: number,
  proposedParentId: number | null,
): boolean {
  if (proposedParentId === null) return false;
  if (proposedParentId === termId) return true;

  const parentById = new Map<number, number | null>();
  for (const t of terms) {
    parentById.set(t.id, t.parentId);
  }

  const visited = new Set<number>([termId]);
  let cursor: number | null = proposedParentId;

  while (cursor !== null) {
    if (visited.has(cursor)) {
      return true;
    }
    visited.add(cursor);
    cursor = parentById.get(cursor) ?? null;
  }

  return false;
}

export function collectDescendantIds<
  T extends { id: number; parentId: number | null },
>(items: readonly T[], rootIds: readonly number[]): Set<number> {
  const childrenByParent = new Map<number, number[]>();
  for (const item of items) {
    if (item.parentId !== null) {
      const bucket = childrenByParent.get(item.parentId);
      if (bucket) {
        bucket.push(item.id);
      } else {
        childrenByParent.set(item.parentId, [item.id]);
      }
    }
  }

  const collected = new Set<number>();
  const stack = [...rootIds];

  while (stack.length > 0) {
    const currentId = stack.pop();
    if (currentId === undefined || collected.has(currentId)) {
      continue;
    }
    collected.add(currentId);
    const children = childrenByParent.get(currentId);
    if (children) {
      for (const childId of children) {
        if (!collected.has(childId)) {
          stack.push(childId);
        }
      }
    }
  }

  return collected;
}
