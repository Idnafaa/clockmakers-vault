// Courier entrypoint for "The Clockmaker's Vault".
//
// The playable thing is not this file: it is the static site under
// game/, three candlelit chambers painted on a canvas, offline, with
// no library fetched and no request made. A brass padlock, a numeric
// keypad and a three-wheel star dial guard the vault door, and each
// answer sits in plain sight somewhere in the rooms.
//
// What runs here, under Node's standard library alone, is delivery:
// copy game/ and screenshots/ into the output folder, then ask the
// vendored make.fun helper to fold that folder into dossier.json for
// the judge. Locally, MAKEFUN_OUTPUT_DIR replaces the grader's
// /output, e.g.  MAKEFUN_OUTPUT_DIR=out node main.ts

import {
  cpSync,
  existsSync,
  mkdirSync,
  writeFileSync,
} from 'node:fs';
import {
  closeSync,
  lstatSync,
  openSync,
  readdirSync,
  readSync,
} from 'node:fs';
import { join as joinPath } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const destination = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function stageFolder(name: string): void {
  const from = joinPath(repoRoot, name);
  const to = joinPath(destination, name);
  mkdirSync(to, { recursive: true });
  if (existsSync(from)) {
    cpSync(from, to, { recursive: true });
  }
}

mkdirSync(destination, { recursive: true });
stageFolder('game');
stageFolder('screenshots');

// Caps the scorer itself applies. Only the text budget changes the
// dossier bytes; the rest mirror refusals the scorer would make
// anyway (shot count/size, game tree size, path length), so a local
// run fails here instead of after submission.
const scorerCaps: DossierCaps = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 262_144 },
  game_max_files: 993,
  game_max_bytes: 50_331_648,
  game_path_max_bytes: 1_000,
};

try {
  const dossier = buildDossier(destination, scorerCaps);
  writeFileSync(joinPath(destination, 'dossier.json'), dossier);
} catch (problem) {
  if (!(problem instanceof DossierError)) throw problem;
  // buildDossier halts at its first objection; report all of them,
  // because the grader never shows this run's output back.
  console.error(explainRefusal(destination, 'game', scorerCaps, problem));
  process.exitCode = 1;
}

// ------------------------------------------------------------------
// Refusal reporting. Walks the staged tree the way buildDossier does
// and collects every breach, one line apiece, reading only listings
// plus the first eight bytes of each screenshot.
// ------------------------------------------------------------------

type RootKind = 'game' | 'app';

function collectRefusals(
  dir: string,
  root: RootKind,
  caps: DossierCaps,
): string[] {
  const lines: string[] = [];
  const pretty = (value: number): string => value.toLocaleString('en-US');
  const capValue = (
    suffix: 'max_files' | 'max_bytes' | 'path_max_bytes',
  ): number | undefined =>
    (caps as unknown as Record<string, number | undefined>)[
      `${root}_${suffix}`
    ];

  const isFolder = (path: string): boolean => {
    try {
      return lstatSync(path).isDirectory();
    } catch {
      return false;
    }
  };

  const listFolder = (path: string, shown: string) => {
    try {
      return readdirSync(path, { withFileTypes: true });
    } catch {
      lines.push(`dossier: ${shown} cannot be read`);
      return [];
    }
  };

  inspectTree();
  inspectShots();
  return lines;

  function inspectTree(): void {
    const treeDir = joinPath(dir, root);
    const entryCap = capValue('max_files') ?? Infinity;
    const byteCap = capValue('max_bytes') ?? Infinity;
    const pathCap = capValue('path_max_bytes') ?? GAME_PATH_MAX_BYTES;

    if (!isFolder(treeDir)) {
      lines.push(
        `dossier: ${root}/ is missing or not a directory ` +
          `(it is a directory of static files, its index.html at its root)`,
      );
      return;
    }

    const plainFiles: { path: string; bytes: number }[] = [];
    const folderNames: string[] = [];
    const overlong: string[] = [];
    const perTopFolder = new Map<string, number>();
    let entryCount = 0;
    const pending: string[] = [''];

    while (pending.length > 0) {
      const rel = pending.pop()!;
      const shown = rel === '' ? `${root}/` : `${root}/${rel}/`;
      const here = rel === '' ? treeDir : joinPath(treeDir, rel);
      for (const entry of listFolder(here, shown)) {
        const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
        const pathBytes = Buffer.byteLength(path);
        if (pathBytes > pathCap) {
          overlong.push(
            `dossier cap: ${root}/${path} is a path of ` +
              `${pretty(pathBytes)} bytes (max ${pretty(pathCap)})`,
          );
        }
        entryCount += 1;
        const top = path.split('/')[0]!;
        const stat = lstatSync(joinPath(treeDir, path));
        if (stat.isDirectory()) {
          folderNames.push(path);
          pending.push(path);
        } else if (stat.isFile()) {
          plainFiles.push({ path, bytes: stat.size });
        } else {
          lines.push(
            `dossier: ${root}/${path} is a symbolic link or special ` +
              `file (${root}/ holds plain files and directories only)`,
          );
        }
        if (rel !== '') {
          perTopFolder.set(top, (perTopFolder.get(top) ?? 0) + 1);
        }
      }
    }

    lines.push(...overlong.slice(0, 5));
    if (overlong.length > 5) {
      lines.push(
        `dossier cap: ... and ${pretty(overlong.length - 5)} more ` +
          `paths under ${root}/ over ${pretty(pathCap)} bytes`,
      );
    }

    if (entryCount > entryCap) {
      const busiest = [...perTopFolder]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([top, count]) => `${root}/${top}/ (${pretty(count)})`);
      lines.push(
        `dossier cap: ${root}/ has ${pretty(entryCount)} files and ` +
          `directories (max ${pretty(entryCap)})` +
          (busiest.length > 0 ? `; the most in ${busiest.join(', ')}` : ''),
      );
    }

    const treeBytes = plainFiles.reduce((sum, f) => sum + f.bytes, 0);
    if (treeBytes > byteCap) {
      const heaviest = [...plainFiles]
        .sort((a, b) => b.bytes - a.bytes)
        .slice(0, 3)
        .map((f) => `${root}/${f.path} (${pretty(f.bytes)} bytes)`);
      lines.push(
        `dossier cap: ${root}/'s files come to ${pretty(treeBytes)} ` +
          `bytes (max ${pretty(byteCap)}); the largest: ` +
          heaviest.join(', '),
      );
    }

    const indexPage = plainFiles.find((f) => f.path === 'index.html');
    if (folderNames.includes('index.html')) {
      lines.push(`dossier: ${root}/index.html is a directory, not the page`);
    } else if (indexPage === undefined) {
      lines.push(
        `dossier: ${root}/index.html is missing ` +
          `(the page a browser opens, at ${root}/'s root)`,
      );
    } else if (indexPage.bytes > INDEX_HTML_MAX_BYTES) {
      lines.push(
        `dossier cap: ${root}/index.html is ${pretty(indexPage.bytes)} ` +
          `bytes (max ${pretty(INDEX_HTML_MAX_BYTES)})`,
      );
    }
  }

  function inspectShots(): void {
    const shotsDir = joinPath(dir, 'screenshots');
    const shotCap = Math.min(
      caps.screenshots?.max ?? DOSSIER_MAX_IMAGES,
      DOSSIER_MAX_IMAGES,
    );
    const shotByteCap = Math.min(
      caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES,
      DOSSIER_MAX_BYTES,
    );

    if (!isFolder(shotsDir)) {
      lines.push(
        'dossier: screenshots/ is missing or not a directory ' +
          '(it holds your PNG or JPEG screenshots, the first by name the cover)',
      );
      return;
    }

    const names = listFolder(shotsDir, 'screenshots/')
      .filter((entry) => entry.isFile() && !entry.name.startsWith('.'))
      .map((entry) => entry.name)
      .sort();

    if (names.length === 0) {
      lines.push(
        'dossier: screenshots/ holds no image (the first by name is the cover)',
      );
    }
    if (names.length > shotCap) {
      lines.push(
        `dossier cap: screenshots/ has ${pretty(names.length)} files ` +
          `(max ${pretty(shotCap)}): ${names.join(', ')}`,
      );
    }

    const pngMagic = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    ]);
    for (const name of names) {
      const path = joinPath(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        lines.push(
          `dossier: screenshots/${name}: a name is letters, digits ` +
            `and . _ -, 1 to 128 characters, not starting with . or -`,
        );
      }
      const size = lstatSync(path).size;
      if (size > shotByteCap) {
        lines.push(
          `dossier cap: screenshots/${name} is ${pretty(size)} bytes ` +
            `(max ${pretty(shotByteCap)})`,
        );
      }
      const head = Buffer.alloc(8);
      const handle = openSync(path, 'r');
      try {
        readSync(handle, head, 0, 8, 0);
      } finally {
        closeSync(handle);
      }
      const looksPng = head.equals(pngMagic);
      const looksJpeg =
        head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!looksPng && !looksJpeg) {
        lines.push(
          `dossier: screenshots/${name} is neither a PNG nor a JPEG ` +
            `(screenshots/ holds only the images: keep a file such as ` +
            `shots.json beside it)`,
        );
      }
    }
  }
}

function explainRefusal(
  dir: string,
  root: RootKind,
  caps: DossierCaps,
  err: Error,
): string {
  let found: string[] = [];
  try {
    found = collectRefusals(dir, root, caps);
  } catch {
    // Something vanished mid-walk; fall back to buildDossier's words.
  }
  if (found.length === 0) {
    return `main.ts: no dossier.json written: ${err.message}`;
  }
  const count =
    found.length === 1 ? '1 reason' : `${found.length} reasons`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this ` +
      `entry (${count}):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
