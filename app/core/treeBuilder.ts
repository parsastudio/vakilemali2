import type { CommentTreeNode, PublicCommentDto } from '~/domain/comment';
import type { TermPublicDto, TermTreeNode } from '~/domain/term';

export function buildCommentTree(flatComments: PublicCommentDto[]): CommentTreeNode[] {
  const map = new Map<number, CommentTreeNode>();
  const roots: CommentTreeNode[] = [];

  for (const comment of flatComments) {
    map.set(comment.id, { ...comment, replies: [] });
  }

  for (const comment of flatComments) {
    const node = map.get(comment.id);
    if (!node) continue;

    if (comment.parentId !== null) {
      const parent = map.get(comment.parentId);
      if (parent) {
        parent.replies.push(node);
        continue;
      }
    }
    roots.push(node);
  }

  return roots.reverse();
}

export function buildTermTree(flatTerms: TermPublicDto[]): TermTreeNode[] {
  const map = new Map<number, TermTreeNode>();
  const roots: TermTreeNode[] = [];

  for (const term of flatTerms) {
    map.set(term.id, { ...term, depth: 0, children: [] });
  }

  for (const term of flatTerms) {
    const node = map.get(term.id);
    if (!node) continue;

    if (term.parentId !== null && term.parentId !== term.id) {
      const parent = map.get(term.parentId);
      if (parent && !wouldCreateTermCycle(flatTerms, term.id, term.parentId)) {
        parent.children.push(node);
        continue;
      }
    }
    roots.push(node);
  }

  function assignDepth(nodes: TermTreeNode[], depth: number): void {
    for (const node of nodes) {
      node.depth = depth;
      assignDepth(node.children, depth + 1);
    }
  }

  assignDepth(roots, 0);
  return roots;
}

export function flattenTermTree(nodes: TermTreeNode[]): TermTreeNode[] {
  const result: TermTreeNode[] = [];
  for (const node of nodes) {
    result.push(node);
    if (node.children.length > 0) {
      result.push(...flattenTermTree(node.children));
    }
  }
  return result;
}

export function wouldCreateTermCycle(
  terms: Array<{ id: number; parentId: number | null }>,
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
