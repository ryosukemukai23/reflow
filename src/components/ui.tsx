import { useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { useI18n } from "@/i18n/I18nProvider";
import { downloadBlob } from "@/lib/download";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "solid" | "ghost";
  small?: boolean;
};

export function Button({ variant = "solid", small, className = "", ...rest }: ButtonProps) {
  const cls = ["btn", variant === "ghost" && "btn--ghost", small && "btn--sm", className]
    .filter(Boolean)
    .join(" ");
  return <button type="button" className={cls} {...rest} />;
}

interface FileButtonProps {
  label: string;
  accept?: string;
  multiple?: boolean;
  directory?: boolean;
  onFiles: (files: FileList) => void;
}

export function FileButton({ label, accept, multiple, directory, onFiles }: FileButtonProps) {
  const dir = directory ? ({ webkitdirectory: "", directory: "" } as object) : {};
  return (
    <label className="btn btn--ghost btn--sm">
      {label}
      <input
        type="file"
        hidden
        accept={accept}
        multiple={multiple || directory}
        {...dir}
        onChange={(e) => {
          if (e.target.files?.length) onFiles(e.target.files);
          e.target.value = "";
        }}
      />
    </label>
  );
}

export function Tabs<T extends string>(props: {
  items: readonly (readonly [T, string])[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="tabs" role="tablist">
      {props.items.map(([id, label]) => (
        <Button
          key={id}
          role="tab"
          aria-selected={props.value === id}
          small
          variant={props.value === id ? "solid" : "ghost"}
          onClick={() => props.onChange(id)}
        >
          {label}
        </Button>
      ))}
    </div>
  );
}

export function CodeBlock({ text, filename }: { text: string; filename?: string }) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <div>
      <div className="row" style={{ marginBottom: 8 }}>
        <Button small variant="ghost" onClick={copy}>
          {copied ? t("common.copied") : t("common.copy")}
        </Button>
        {filename && (
          <Button small variant="ghost" onClick={() => downloadBlob(filename, text)}>
            {t("common.save", { name: filename })}
          </Button>
        )}
      </div>
      <pre className="code">{text}</pre>
    </div>
  );
}

export const Stat = ({ value, label }: { value: ReactNode; label: string }) => (
  <div className="stat">
    <b>{value}</b>
    <span>{label}</span>
  </div>
);

export const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <label className="field">
    {label}
    {children}
  </label>
);

export async function readText(file: File): Promise<string> {
  return file.text();
}
