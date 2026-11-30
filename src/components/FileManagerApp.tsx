import React, { useState } from 'react';
import {
  Folder,
  FileText,
  ArrowUp,
  FolderPlus,
  FilePlus,
  Trash2,
  Save,
  ChevronRight,
} from 'lucide-react';
import {
  FsNode,
  getNodeAtPath,
  listDirEntries,
  makeDirNode,
  removeNode,
  resolvePath,
  writeFileNode,
} from '../core/virtualFs';

interface FileManagerAppProps {
  fs: FsNode;
  onUpdateFs: (nextFs: FsNode) => void;
}

export const FileManagerApp: React.FC<FileManagerAppProps> = ({ fs, onUpdateFs }) => {
  const [currentPath, setCurrentPath] = useState('/home/kali');
  const [selectedFilePath, setSelectedFilePath] = useState<string | null>('/home/kali/notes.txt');
  const [draftContent, setDraftContent] = useState<string>(
    () => getNodeAtPath(fs, '/home/kali/notes.txt')?.content ?? ''
  );
  const [newItemName, setNewItemName] = useState('');
  const [createType, setCreateType] = useState<'file' | 'dir' | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  const entries = listDirEntries(fs, currentPath, true) ?? [];
  const selectedNode = selectedFilePath ? getNodeAtPath(fs, selectedFilePath) : null;

  const breadcrumbs = currentPath === '/' ? ['/'] : ['/', ...currentPath.split('/').filter(Boolean)];

  const openEntry = (entry: FsNode) => {
    const targetPath = resolvePath(currentPath, entry.name);
    if (entry.type === 'dir') {
      setCurrentPath(targetPath);
      setErrorMsg('');
    } else {
      setSelectedFilePath(targetPath);
      setDraftContent(entry.content ?? '');
      setSavedNotice(false);
    }
  };

  const navigateUp = () => {
    if (currentPath === '/') return;
    setCurrentPath(resolvePath(currentPath, '..'));
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newItemName.trim();
    if (!clean || clean.includes('/')) {
      setErrorMsg('Enter a valid file or folder name without slashes.');
      return;
    }
    const targetPath = resolvePath(currentPath, clean);
    const res =
      createType === 'dir'
        ? makeDirNode(fs, targetPath)
        : writeFileNode(fs, targetPath, '#!/bin/bash\n');
    if (res.error) {
      setErrorMsg(res.error);
      return;
    }
    onUpdateFs(res.nextRoot);
    setNewItemName('');
    setCreateType(null);
    setErrorMsg('');
    if (createType === 'file') {
      setSelectedFilePath(targetPath);
      setDraftContent('#!/bin/bash\n');
    }
  };

  const handleDelete = (entry: FsNode) => {
    const targetPath = resolvePath(currentPath, entry.name);
    const res = removeNode(fs, targetPath);
    if (res.error) {
      setErrorMsg(res.error);
      return;
    }
    onUpdateFs(res.nextRoot);
    if (selectedFilePath === targetPath) {
      setSelectedFilePath(null);
      setDraftContent('');
    }
  };

  const handleSaveFile = () => {
    if (!selectedFilePath) return;
    const res = writeFileNode(fs, selectedFilePath, draftContent);
    if (res.error) {
      setErrorMsg(res.error);
      return;
    }
    onUpdateFs(res.nextRoot);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-slate-50/95 dark:bg-[#0B0F17]/95">
      <div className="px-4 sm:px-6 lg:px-8 py-4 border-b border-slate-200 dark:border-slate-800 shrink-0">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={navigateUp}
              disabled={currentPath === '/'}
              aria-label="Go to parent directory"
              className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] flex items-center justify-center text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer"
            >
              <ArrowUp className="w-4 h-4" />
            </button>
            <nav aria-label="Directory path" className="flex items-center flex-wrap gap-1 font-mono text-xs">
              {breadcrumbs.map((crumb, idx) => {
                const pathSoFar =
                  idx === 0 ? '/' : '/' + breadcrumbs.slice(1, idx + 1).join('/');
                return (
                  <React.Fragment key={pathSoFar}>
                    {idx > 1 && <ChevronRight className="w-3.5 h-3.5 text-slate-400" />}
                    <button
                      type="button"
                      onClick={() => setCurrentPath(pathSoFar)}
                      className="min-h-[36px] px-2 rounded-lg hover:bg-slate-200/70 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 cursor-pointer"
                    >
                      {crumb === '/' ? 'root' : crumb}
                    </button>
                  </React.Fragment>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setCreateType('dir');
                setErrorMsg('');
              }}
              className="min-h-[44px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131B26] text-xs font-medium text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <FolderPlus className="w-4 h-4 text-[#2E86DE]" />
              <span>New Folder</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setCreateType('file');
                setErrorMsg('');
              }}
              className="min-h-[44px] px-3.5 rounded-xl bg-[#2E86DE] hover:bg-[#2573C2] text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <FilePlus className="w-4 h-4" />
              <span>New File</span>
            </button>
          </div>
        </div>

        {createType && (
          <form
            onSubmit={handleCreateSubmit}
            className="max-w-6xl mx-auto mt-3 flex flex-wrap items-center gap-2"
          >
            <label htmlFor="new-fs-name" className="sr-only">
              New {createType === 'dir' ? 'folder' : 'file'} name
            </label>
            <input
              id="new-fs-name"
              type="text"
              value={newItemName}
              onChange={(e) => setNewItemName(e.target.value)}
              placeholder={createType === 'dir' ? 'folder-name' : 'script.sh'}
              className="flex-1 min-w-[180px] min-h-[44px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131B26] font-mono text-sm text-slate-900 dark:text-white"
            />
            <button
              type="submit"
              className="min-h-[44px] px-4 rounded-xl bg-[#2E86DE] text-white text-xs font-medium cursor-pointer"
            >
              Create
            </button>
            <button
              type="button"
              onClick={() => {
                setCreateType(null);
                setNewItemName('');
                setErrorMsg('');
              }}
              className="min-h-[44px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
            >
              Cancel
            </button>
          </form>
        )}

        {errorMsg && (
          <p role="alert" className="max-w-6xl mx-auto mt-2 text-xs font-medium text-rose-500">
            {errorMsg}
          </p>
        )}
      </div>

      <div className="flex-1 overflow-y-auto kali-scroll px-4 sm:px-6 lg:px-8 py-5">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Directory Listing */}
          <div className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] divide-y divide-slate-100 dark:divide-slate-800/80">
            {entries.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">Directory is empty.</div>
            ) : (
              entries.map((entry) => (
                <div
                  key={entry.name}
                  className="flex items-center justify-between gap-2 px-3 py-2 hover:bg-slate-50 dark:hover:bg-slate-800/40"
                >
                  <button
                    type="button"
                    onClick={() => openEntry(entry)}
                    className="flex-1 min-h-[44px] flex items-center gap-3 text-left min-w-0 cursor-pointer"
                  >
                    {entry.type === 'dir' ? (
                      <Folder className="w-4 h-4 text-[#2E86DE] shrink-0" />
                    ) : (
                      <FileText className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="font-mono text-sm text-slate-900 dark:text-slate-100 truncate">
                        {entry.name}
                      </div>
                      <div className="font-mono text-xs text-slate-500 tabular-nums">
                        {entry.permissions} · {entry.size} B
                      </div>
                    </div>
                  </button>

                  {currentPath.startsWith('/home/kali') && (
                    <button
                      type="button"
                      onClick={() => handleDelete(entry)}
                      aria-label={`Delete ${entry.name}`}
                      className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))
            )}
          </div>

          {/* File Inspector / Editor */}
          <div className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] p-4 flex flex-col gap-3">
            {selectedNode && selectedNode.type === 'file' ? (
              <>
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="font-mono text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {selectedFilePath}
                    </h2>
                    <p className="text-xs text-slate-500 font-mono">
                      {selectedNode.permissions} · owner: {selectedNode.owner}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleSaveFile}
                    className="min-h-[44px] px-4 rounded-xl bg-[#2E86DE] hover:bg-[#2573C2] text-white text-xs font-medium inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{savedNotice ? 'Saved' : 'Save'}</span>
                  </button>
                </div>
                <label htmlFor="file-editor-area" className="sr-only">
                  File contents editor
                </label>
                <textarea
                  id="file-editor-area"
                  value={draftContent}
                  onChange={(e) => setDraftContent(e.target.value)}
                  rows={12}
                  spellCheck={false}
                  className="w-full flex-1 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0F17] font-mono text-xs leading-relaxed text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2E86DE]/60"
                />
              </>
            ) : (
              <div className="py-16 text-center text-xs text-slate-500">
                Select any file to view or edit its contents. Changes sync immediately with the Zsh Terminal.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
