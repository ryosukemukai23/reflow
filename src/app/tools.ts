import { createElement, lazy, type ComponentType, type LazyExoticComponent } from "react";
import { Usage } from "@/components/Usage";
import { USAGE } from "./usage";

export interface Tool {
  id: string;
  label: string;
  Component: LazyExoticComponent<ComponentType>;
}

type Loader = () => Promise<{ default: ComponentType }>;

function tool(id: string, label: string, load: Loader): Tool {
  return {
    id,
    label,
    Component: lazy(async () => {
      const mod = await load();
      const Inner = mod.default;
      const Wrapped: ComponentType = () =>
        createElement("div", null, createElement(Usage, { steps: USAGE[id] ?? [] }), createElement(Inner));
      return { default: Wrapped };
    }),
  };
}

export const TOOLS: Tool[] = [
  tool("fix", "Responsive Fix", () => import("@/features/responsive-fix/ResponsiveFix")),
  tool("cleanup", "CSS クリーンアップ", () => import("@/features/cleanup/CleanupTool")),
  tool("resize", "画像リサイズ", () => import("@/features/resize/ResizeTool")),
  tool("merge", "コード差分", () => import("@/features/merge/MergeTool")),
  tool("clone", "Site Clone", () => import("@/features/clone/CloneTool")),
];
