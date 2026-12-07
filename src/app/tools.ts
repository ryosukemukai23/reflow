import { lazy, type ComponentType, type LazyExoticComponent } from "react";

export interface Tool {
  id: string;
  label: string;
  Component: LazyExoticComponent<ComponentType>;
}

export const TOOLS: Tool[] = [
  {
    id: "fix",
    label: "Responsive Fix",
    Component: lazy(() => import("@/features/responsive-fix/ResponsiveFix")),
  },
  {
    id: "cleanup",
    label: "CSS クリーンアップ",
    Component: lazy(() => import("@/features/cleanup/CleanupTool")),
  },
  {
    id: "resize",
    label: "画像リサイズ",
    Component: lazy(() => import("@/features/resize/ResizeTool")),
  },
  { id: "merge", label: "コード差分", Component: lazy(() => import("@/features/merge/MergeTool")) },
  {
    id: "packer",
    label: "Site Packer",
    Component: lazy(() => import("@/features/packer/PackerTool")),
  },
  {
    id: "clone",
    label: "Site Clone",
    Component: lazy(() => import("@/features/clone/CloneTool")),
  },
];
