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

// Node の CLI と bridge が要るツール（clone・check・sitemap）は、手元の npm run dev だけで登録する。
// DEV が false の build では、この分岐ごと消え、chunk も出力されない。
const nodeOnly: Tool[] = import.meta.env.DEV
  ? [
      tool("clone", "tool.clone", () => import("@/features/clone/CloneTool")),
      tool("check", "tool.check", () => import("@/features/check/CheckTool")),
      tool("sitemap", "tool.sitemap", () => import("@/features/sitemap/SitemapTool")),
    ]
  : [];

export const TOOLS: Tool[] = [
  tool("resize", "tool.resize", () => import("@/features/resize/ResizeTool")),
  tool("privacy", "tool.privacy", () => import("@/features/privacy/PrivacyTool")),
  tool("cleanup", "tool.cleanup", () => import("@/features/cleanup/CleanupTool")),
  tool("merge", "tool.merge", () => import("@/features/merge/MergeTool")),
  ...nodeOnly,
  tool("path-convert", "tool.pathConvert", () => import("@/features/path-convert/PathConvertTool")),
  tool("tag-check", "tool.tagCheck", () => import("@/features/tag-check/TagCheckTool")),
  tool("comment-remove", "tool.commentRemove", () => import("@/features/comment-remove/CommentRemoveTool")),
  tool("password-base64", "tool.passwordBase64", () => import("@/features/password-base64/PasswordBase64Tool")),
  tool("dummy-text", "tool.dummyText", () => import("@/features/dummy-text/DummyTextTool")),
  tool("dummy-image", "tool.dummyImage", () => import("@/features/dummy-image/DummyImageTool")),
];
