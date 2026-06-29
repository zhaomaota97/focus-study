import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { GraphNode, ChatMsg, NodeStatus } from '@/lib/types';

export interface Session {
  id: string;
  topic: string;
  nodes: Record<string, GraphNode>;
  rootId: string;
  activeId: string | null;
  createdAt: number;
  /** 该会话内的节点 id 计数器 */
  seq: number;
}

interface GraphState {
  sessions: Session[]; // 最近的在前
  currentId: string | null; // null => 显示首页

  newSession: (topic: string) => void;
  loadSession: (id: string) => void;
  deleteSession: (id: string) => void;
  goHome: () => void;

  // 以下操作作用于当前会话
  select: (id: string) => void;
  setStatus: (id: string, status: NodeStatus) => void;
  markKnown: (id: string) => void;
  /** 新建一个子概念，返回其 id */
  addChild: (parentId: string, label: string) => string;
  /** 合并：把 parentId 追加为 childId 的父（DAG 边），不重复建点 */
  linkParent: (childId: string, parentId: string) => void;
  setExplanation: (id: string, text: string) => void;
  setViz: (id: string, source: string) => void;
  pushChat: (id: string, msg: ChatMsg) => void;
}

const genId = () =>
  typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2);

// SSR 安全的存储（服务端无 localStorage）
const safeStorage = (): Storage =>
  typeof window !== 'undefined'
    ? window.localStorage
    : ({
        getItem: () => null,
        setItem: () => {},
        removeItem: () => {},
      } as unknown as Storage);

export const useGraph = create<GraphState>()(
  persist(
    (set, get) => {
      // 在当前会话上做不可变更新
      const patch = (fn: (s: Session) => Session) =>
        set((st) => ({
          sessions: st.sessions.map((s) =>
            s.id === st.currentId ? fn(s) : s,
          ),
        }));

      return {
        sessions: [],
        currentId: null,

        newSession: (topic) => {
          const rootId = '1';
          const root: GraphNode = {
            id: rootId,
            label: topic,
            parentId: null,
            parents: [],
            depth: 0,
            status: 'unknown',
            children: [],
            vizSource: '',
            explanation: '',
            chat: [],
          };
          const session: Session = {
            id: genId(),
            topic,
            nodes: { [rootId]: root },
            rootId,
            activeId: rootId,
            createdAt: Date.now(),
            seq: 2,
          };
          set((st) => ({
            sessions: [session, ...st.sessions],
            currentId: session.id,
          }));
        },

        loadSession: (id) => set({ currentId: id }),

        deleteSession: (id) =>
          set((st) => ({
            sessions: st.sessions.filter((s) => s.id !== id),
            currentId: st.currentId === id ? null : st.currentId,
          })),

        goHome: () => set({ currentId: null }),

        select: (id) => patch((s) => ({ ...s, activeId: id })),

        setStatus: (id, status) =>
          patch((s) => ({
            ...s,
            nodes: { ...s.nodes, [id]: { ...s.nodes[id], status } },
          })),

        markKnown: (id) =>
          patch((s) => ({
            ...s,
            nodes: { ...s.nodes, [id]: { ...s.nodes[id], status: 'known' } },
          })),

        addChild: (parentId, label) => {
          let newId = '';
          patch((s) => {
            const parent = s.nodes[parentId];
            if (!parent) return s;
            const id = String(s.seq);
            newId = id;
            const child: GraphNode = {
              id,
              label,
              parentId,
              parents: [parentId],
              depth: parent.depth + 1,
              status: 'unknown',
              children: [],
              vizSource: '',
              explanation: '',
              chat: [],
            };
            return {
              ...s,
              seq: s.seq + 1,
              nodes: {
                ...s.nodes,
                [id]: child,
                [parentId]: { ...parent, children: [...parent.children, id] },
              },
            };
          });
          return newId;
        },

        linkParent: (childId, parentId) =>
          patch((s) => {
            const c = s.nodes[childId];
            if (!c || childId === parentId || !s.nodes[parentId]) return s;
            const parents = c.parents ?? (c.parentId ? [c.parentId] : []);
            if (parents.includes(parentId)) return s;
            return {
              ...s,
              nodes: {
                ...s.nodes,
                [childId]: { ...c, parents: [...parents, parentId] },
              },
            };
          }),

        setExplanation: (id, text) =>
          patch((s) => ({
            ...s,
            nodes: { ...s.nodes, [id]: { ...s.nodes[id], explanation: text } },
          })),

        setViz: (id, source) =>
          patch((s) => ({
            ...s,
            nodes: { ...s.nodes, [id]: { ...s.nodes[id], vizSource: source } },
          })),

        pushChat: (id, msg) =>
          patch((s) => ({
            ...s,
            nodes: {
              ...s.nodes,
              [id]: { ...s.nodes[id], chat: [...s.nodes[id].chat, msg] },
            },
          })),
      };
    },
    {
      name: 'focus-study-sessions',
      storage: createJSONStorage(safeStorage),
      partialize: (st) => ({ sessions: st.sessions, currentId: st.currentId }),
    },
  ),
);

/** 取当前会话（不存在则 null） */
export const selectCurrent = (st: GraphState): Session | null =>
  st.sessions.find((s) => s.id === st.currentId) ?? null;
