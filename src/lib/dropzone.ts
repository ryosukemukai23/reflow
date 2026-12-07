export interface PickedFile {
  file: File;
  path: string;
}

type Entry = FileSystemEntry;

const readEntries = (reader: FileSystemDirectoryReader) =>
  new Promise<Entry[]>((resolve, reject) => reader.readEntries(resolve, reject));

async function walk(entry: Entry, parent: string, out: PickedFile[]): Promise<void> {
  if (entry.isFile) {
    const file = await new Promise<File>((res, rej) =>
      (entry as FileSystemFileEntry).file(res, rej),
    );
    out.push({ file, path: parent + entry.name });
    return;
  }
  if (!entry.isDirectory) return;
  const reader = (entry as FileSystemDirectoryEntry).createReader();
  const children: Entry[] = [];
  for (let batch = await readEntries(reader); batch.length; batch = await readEntries(reader)) {
    children.push(...batch);
  }
  await Promise.all(children.map((c) => walk(c, `${parent}${entry.name}/`, out)));
}

/** D&Dされたファイル／フォルダを再帰的に展開する */
export async function collectDropped(dt: DataTransfer): Promise<PickedFile[]> {
  const entries = [...dt.items].map((i) => i.webkitGetAsEntry()).filter((e): e is Entry => !!e);
  const out: PickedFile[] = [];
  if (entries.length) await Promise.all(entries.map((e) => walk(e, "", out)));
  else for (const f of dt.files) out.push({ file: f, path: f.name });
  return out;
}

export const fromFileList = (list: FileList | null): PickedFile[] =>
  [...(list ?? [])].map((file) => ({ file, path: file.webkitRelativePath || file.name }));
