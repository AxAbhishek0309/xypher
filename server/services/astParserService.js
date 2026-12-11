import path from 'node:path';
import ts from 'typescript';

const RESOLVE_EXTENSIONS = ['.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs'];

export function categorizeFilePath(filePath) {
  const lower = filePath.toLowerCase();
  if (/(^|\/)(main|index|app|server|start)\.(js|jsx|ts|tsx|mjs|cjs)$/.test(lower)) {
    return 'entry';
  }
  if (/(^|\/)(pages|routes|views)\//.test(lower)) return 'page';
  if (/(^|\/)(services|api|controllers|models)\//.test(lower)) return 'service';
  if (/(^|\/)(config|constants|theme|vite\.config|tsconfig|eslint\.config)/.test(lower)) {
    return 'configuration';
  }
  if (/(^|\/)(utils|helpers|hooks|store|lib)\//.test(lower)) return 'utility';
  return 'component';
}

function getScriptKind(filePath) {
  const ext = path.posix.extname(filePath).toLowerCase();
  if (ext === '.tsx') return ts.ScriptKind.TSX;
  if (ext === '.ts') return ts.ScriptKind.TS;
  if (ext === '.jsx') return ts.ScriptKind.JSX;
  return ts.ScriptKind.JS;
}

/**
 * Extract internal/relative module specifiers from a single JS/JSX/TS/TSX file using the TypeScript AST.
 */
export function extractImportSpecifiers(filePath, sourceCode) {
  const sourceFile = ts.createSourceFile(
    filePath,
    sourceCode,
    ts.ScriptTarget.Latest,
    true,
    getScriptKind(filePath),
  );

  const specifiers = new Set();

  function visit(node) {
    if (
      ts.isImportDeclaration(node) &&
      node.moduleSpecifier &&
      ts.isStringLiteral(node.moduleSpecifier)
    ) {
      specifiers.add(node.moduleSpecifier.text);
    } else if (
      ts.isExportDeclaration(node) &&
      node.moduleSpecifier &&
      ts.isStringLiteral(node.moduleSpecifier)
    ) {
      specifiers.add(node.moduleSpecifier.text);
    } else if (ts.isCallExpression(node) && node.arguments.length >= 1) {
      const firstArg = node.arguments[0];
      const isDynamicImport = node.expression.kind === ts.SyntaxKind.ImportKeyword;
      const isRequireCall =
        ts.isIdentifier(node.expression) && node.expression.text === 'require';
      if ((isDynamicImport || isRequireCall) && ts.isStringLiteral(firstArg)) {
        specifiers.add(firstArg.text);
      }
    }
    ts.forEachChild(node, visit);
  }

  visit(sourceFile);
  return [...specifiers];
}

export function resolveImportTarget(fromPath, specifier, fileSet) {
  if (!specifier) return null;

  let baseTarget = null;
  if (specifier.startsWith('./') || specifier.startsWith('../')) {
    const fromDir = path.posix.dirname(fromPath);
    baseTarget = path.posix.normalize(path.posix.join(fromDir, specifier));
  } else if (specifier.startsWith('@/')) {
    baseTarget = path.posix.normalize(`src/${specifier.slice(2)}`);
  } else {
    // External package import (react, express, lodash, etc.)
    return null;
  }

  const candidates = [baseTarget];
  for (const ext of RESOLVE_EXTENSIONS) {
    candidates.push(`${baseTarget}${ext}`);
  }
  for (const ext of RESOLVE_EXTENSIONS) {
    candidates.push(path.posix.join(baseTarget, `index${ext}`));
  }

  // Also handle TypeScript ESM style imports (e.g. ./foo.js resolving to ./foo.ts)
  const strippedExt = baseTarget.replace(/\.(js|jsx|mjs|cjs)$/i, '');
  if (strippedExt !== baseTarget) {
    for (const ext of RESOLVE_EXTENSIONS) {
      candidates.push(`${strippedExt}${ext}`);
    }
  }

  for (const candidate of candidates) {
    if (fileSet.has(candidate)) {
      return candidate;
    }
  }
  return null;
}

/**
 * Parse all repository source files into `{ nodes, edges }` dependency graph.
 */
export function buildDependencyGraphFromFiles(files) {
  const fileSet = new Set(files.map((f) => f.path));

  const nodes = files.map((f) => ({
    id: f.path,
    label: path.posix.basename(f.path),
    path: f.path,
    category: categorizeFilePath(f.path),
  }));

  const seenEdges = new Set();
  const edges = [];

  for (const file of files) {
    let specifiers = [];
    try {
      specifiers = extractImportSpecifiers(file.path, file.code);
    } catch {
      specifiers = [];
    }

    for (const specifier of specifiers) {
      const target = resolveImportTarget(file.path, specifier, fileSet);
      if (!target) continue;
      const key = `${file.path}->${target}`;
      if (seenEdges.has(key)) continue;
      seenEdges.add(key);
      edges.push({
        id: `${file.path}-${target}`,
        source: file.path,
        target,
        type: 'import',
      });
    }
  }

  return { nodes, edges };
}
