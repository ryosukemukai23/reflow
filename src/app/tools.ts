import { createElement, lazy, type ComponentType, type LazyExoticComponent } from "react";
import { Usage } from "@/components/Usage";
import type { MessageKey } from "@/i18n/messages";

export interface Tool {
  id: string;
  labelKey: MessageKey;
  Component: LazyExoticComponent<ComponentType>;
}

type Loader = () => Promise<{ default: ComponentType }>;

function tool(id: string, labelKey: MessageKey, load: Loader): Tool {
  return {
    id,
    labelKey,
    Component: lazy(async () => {
      const mod = await load();
      const Inner = mod.default;
      const Wrapped: ComponentType = () =>
        createElement("div", null, createElement(Usage, { id }), createElement(Inner));
      return { default: Wrapped };
    }),
  };
}

export const TOOLS: Tool[] = [
  tool("privacy", "tool.privacy", () => import("@/features/privacy/PrivacyTool")),
  tool("cleanup", "tool.cleanup", () => import("@/features/cleanup/CleanupTool")),
  tool("resize", "tool.resize", () => import("@/features/resize/ResizeTool")),
  tool("merge", "tool.merge", () => import("@/features/merge/MergeTool")),
  tool("clone", "tool.clone", () => import("@/features/clone/CloneTool")),
  tool("check", "tool.check", () => import("@/features/check/CheckTool")),
  tool("sitemap", "tool.sitemap", () => import("@/features/sitemap/SitemapTool")),
  tool("path-convert", "tool.pathConvert", () => import("@/features/path-convert/PathConvertTool")),
];
