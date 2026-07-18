import { useMemo, useState } from "react";

interface FileTreeProps {
  filePaths: string[];
  activeFilePath?: string;
  onSelectFile: (path: string) => void;
}

interface TreeNode {
  name: string;
  path: string;
  isFile: boolean;
  children: TreeNode[];
}

function insertNode(root: TreeNode, filePath: string): void {
  const parts = filePath.split("/").filter(Boolean);
  let current = root;
  let runningPath = "";

  for (let index = 0; index < parts.length; index += 1) {
    const part = parts[index];
    runningPath = runningPath ? `${runningPath}/${part}` : part;
    const isFile = index === parts.length - 1;
    let child = current.children.find((entry) => entry.name === part && entry.isFile === isFile);

    if (!child) {
      child = { name: part, path: runningPath, isFile, children: [] };
      current.children.push(child);
      current.children.sort((a, b) => {
        if (a.isFile !== b.isFile) {
          return a.isFile ? 1 : -1;
        }
        return a.name.localeCompare(b.name);
      });
    }

    current = child;
  }
}

function buildTree(filePaths: string[]): TreeNode {
  const root: TreeNode = {
    name: "root",
    path: "",
    isFile: false,
    children: []
  };

  for (const filePath of filePaths) {
    insertNode(root, filePath);
  }

  return root;
}

interface FileTreeNodeProps {
  node: TreeNode;
  depth: number;
  activeFilePath?: string;
  onSelectFile: (path: string) => void;
}

function FileTreeNode(props: FileTreeNodeProps): React.JSX.Element {
  const [expanded, setExpanded] = useState(true);

  if (props.node.isFile) {
    return (
      <button
        type="button"
        className={props.activeFilePath === props.node.path ? "tree-file active" : "tree-file"}
        style={{ paddingLeft: `${props.depth * 14 + 10}px` }}
        onClick={() => props.onSelectFile(props.node.path)}
      >
        {props.node.name}
      </button>
    );
  }

  return (
    <div>
      <button
        type="button"
        className="tree-folder"
        style={{ paddingLeft: `${props.depth * 14 + 10}px` }}
        onClick={() => setExpanded((current) => !current)}
      >
        {expanded ? "▾" : "▸"} {props.node.name}
      </button>
      {expanded
        ? props.node.children.map((child) => (
            <FileTreeNode
              key={`${child.path}:${child.isFile ? "file" : "folder"}`}
              node={child}
              depth={props.depth + 1}
              activeFilePath={props.activeFilePath}
              onSelectFile={props.onSelectFile}
            />
          ))
        : null}
    </div>
  );
}

export function FileTree(props: FileTreeProps): React.JSX.Element {
  const [search, setSearch] = useState("");

  const filteredPaths = useMemo(() => {
    if (!search.trim()) {
      return props.filePaths;
    }
    const lowered = search.trim().toLowerCase();
    return props.filePaths.filter((path) => path.toLowerCase().includes(lowered));
  }, [props.filePaths, search]);

  const tree = useMemo(() => buildTree(filteredPaths), [filteredPaths]);

  return (
    <aside className="file-tree">
      <input
        aria-label="Search files"
        className="file-search"
        placeholder="Search files..."
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />
      <div className="file-tree-scroll">
        {tree.children.map((child) => (
          <FileTreeNode
            key={`${child.path}:${child.isFile ? "file" : "folder"}`}
            node={child}
            depth={0}
            activeFilePath={props.activeFilePath}
            onSelectFile={props.onSelectFile}
          />
        ))}
      </div>
    </aside>
  );
}
