import * as check from "./dict/check";
import * as cleanup from "./dict/cleanup";
import * as clone from "./dict/clone";
import * as common from "./dict/common";
import * as merge from "./dict/merge";
import * as pathConvert from "./dict/path-convert";
import * as privacy from "./dict/privacy";
import * as resize from "./dict/resize";
import * as sitemap from "./dict/sitemap";
import * as tagCheck from "./dict/tag-check";
import * as commentRemove from "./dict/comment-remove";
import * as passwordBase64 from "./dict/password-base64";
import * as dummyText from "./dict/dummy-text";
import * as dummyImage from "./dict/dummy-image";

export type Lang = "ja" | "en";

export const ja = {
  ...common.ja,
  ...privacy.ja,
  ...check.ja,
  ...cleanup.ja,
  ...resize.ja,
  ...merge.ja,
  ...clone.ja,
  ...sitemap.ja,
  ...pathConvert.ja,
  ...tagCheck.ja,
  ...commentRemove.ja,
  ...passwordBase64.ja,
  ...dummyText.ja,
  ...dummyImage.ja,
} as const;

export type MessageKey = keyof typeof ja;

export const en: Record<MessageKey, string> = {
  ...common.en,
  ...privacy.en,
  ...check.en,
  ...cleanup.en,
  ...resize.en,
  ...merge.en,
  ...clone.en,
  ...sitemap.en,
  ...pathConvert.en,
  ...tagCheck.en,
  ...commentRemove.en,
  ...passwordBase64.en,
  ...dummyText.en,
  ...dummyImage.en,
};

export const MESSAGES: Record<Lang, Record<MessageKey, string>> = { ja, en };

export function translate(
  lang: Lang,
  key: MessageKey,
  params?: Record<string, string | number>,
): string {
  const template = MESSAGES[lang][key];
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (whole, name: string) =>
    name in params ? String(params[name]) : whole,
  );
}
