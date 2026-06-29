export type NodeStatus = 'unknown' | 'known' | 'loading';

export interface ChatMsg {
  role: 'user' | 'assistant';
  content: string;
}

export interface GraphNode {
  id: string;
  label: string;
  /** 主父节点（用于布局与深度）。根为 null */
  parentId: string | null;
  /** 全部父节点（含主父）。合并去重后一个概念可被多个枝干引用 → DAG */
  parents?: string[];
  depth: number;
  status: NodeStatus;
  children: string[];
  /** 该节点最近一次生成的 React 可视化组件源码（空串表示尚未生成） */
  vizSource: string;
  /** AI 导师讲解文字（可含 [[术语]] 标记，渲染为可点下划线词） */
  explanation?: string;
  chat: ChatMsg[];
}
