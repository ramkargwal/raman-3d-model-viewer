import React, { useEffect, useRef, useState } from 'react';
import {
  FolderOpen,
  RotateCcw,
  RefreshCw,
  Camera,
  ChevronDown,
  FolderGit2,
  Check,
  FileBox,
} from 'lucide-react';
import {
  REPOSITORY_MODELS_FOLDER,
  RepositoryModelItem,
  formatFileSize,
} from '../utils/viewerLogic';
import { PWAInstallButton } from './PWAInstallButton';

export interface TopToolbarProps {
  repositoryModels: readonly RepositoryModelItem[];
  loadedFileName: string;
  isLoadingRepoModels?: boolean;
  onSelectRepoModel: (model: RepositoryModelItem) => void;
  onRefreshRepoModels: () => void;
  onUploadFile: (file: File) => void;
  onCaptureScreenshot: () => void;
  onResetCamera: () => void;
  onResetModel: () => void;
}

export const TopToolbar: React.FC<TopToolbarProps> = React.memo(
  ({
    repositoryModels,
    loadedFileName,
    isLoadingRepoModels = false,
    onSelectRepoModel,
    onRefreshRepoModels,
    onUploadFile,
    onCaptureScreenshot,
    onResetCamera,
    onResetModel,
  }) => {
    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const dropdownRef = useRef<HTMLDivElement | null>(null);
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);

    useEffect(() => {
      if (!isDropdownOpen) return;

      const handlePointerDownOutside = (e: MouseEvent) => {
        if (
          dropdownRef.current &&
          !dropdownRef.current.contains(e.target as Node)
        ) {
          setIsDropdownOpen(false);
        }
      };

      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          setIsDropdownOpen(false);
        }
      };

      document.addEventListener('mousedown', handlePointerDownOutside);
      document.addEventListener('keydown', handleKeyDown);
      return () => {
        document.removeEventListener('mousedown', handlePointerDownOutside);
        document.removeEventListener('keydown', handleKeyDown);
      };
    }, [isDropdownOpen]);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        onUploadFile(file);
        e.target.value = '';
      }
    };

    const handleToggleDropdown = () => {
      const nextOpen = !isDropdownOpen;
      setIsDropdownOpen(nextOpen);
      if (nextOpen) {
        onRefreshRepoModels();
      }
    };

    return (
      <header className="relative z-30 flex items-center justify-between gap-4 px-5 py-2.5 bg-slate-900 border-b border-slate-800 shrink-0">
        <div className="flex items-center gap-2.5 shrink-0">
          <img
            src="./icon.svg"
            alt="3D Model Viewer Icon"
            data-testid="app-brand-icon"
            className="w-6 h-6 rounded-md shrink-0 shadow-sm"
          />
          <h1 className="text-sm font-bold tracking-tight text-slate-100 whitespace-nowrap">
            3D Model Viewer
          </h1>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <PWAInstallButton />

          {/* Repository Models Dropdown Menu (linked to GitHub repository models/ folder) */}
          <div ref={dropdownRef} className="relative">
            <button
              type="button"
              onClick={handleToggleDropdown}
              aria-haspopup="listbox"
              aria-expanded={isDropdownOpen}
              data-testid="repo-models-dropdown-btn"
              className="flex items-center gap-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-sky-500/40 text-slate-100 font-semibold px-3 py-1.5 text-xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <FolderGit2 className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <span>Repository Models</span>
              <span className="rounded bg-sky-500/20 px-1.5 py-0.2 text-[10px] font-mono-tabular text-sky-300">
                {repositoryModels.length}
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-slate-300 shrink-0 transition-transform duration-150 ${
                  isDropdownOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {isDropdownOpen && (
              <div
                role="listbox"
                aria-label="GitHub Repository 3D Models"
                data-testid="repo-models-dropdown-menu"
                className="absolute right-0 mt-1.5 w-76 rounded-xl bg-slate-900 border border-slate-700 shadow-2xl overflow-hidden z-50"
              >
                <div className="flex items-center justify-between gap-2 px-3 py-2 bg-slate-950/90 border-b border-slate-800">
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold text-slate-200">
                      GitHub Repository Models
                    </div>
                    <div className="text-[10px] font-mono-tabular text-sky-400 truncate">
                      Folder: /{REPOSITORY_MODELS_FOLDER}/
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRefreshRepoModels();
                    }}
                    title="Refresh repository models list"
                    data-testid="refresh-repo-models-btn"
                    className="p-1 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
                  >
                    <RefreshCw
                      className={`w-3 h-3 ${
                        isLoadingRepoModels ? 'animate-spin text-sky-400' : ''
                      }`}
                    />
                  </button>
                </div>

                <div className="max-h-68 overflow-y-auto divide-y divide-slate-800/70">
                  {repositoryModels.length === 0 ? (
                    <div className="px-3 py-4 text-center text-xs text-slate-400">
                      No .glb or .gltf models found in /{REPOSITORY_MODELS_FOLDER}/
                    </div>
                  ) : (
                    repositoryModels.map((model) => {
                      const isSelected = loadedFileName === model.fileName;
                      const sizeLabel = formatFileSize(model.sizeBytes);
                      return (
                        <button
                          key={model.fileName}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          data-testid={`repo-model-item-${model.fileName}`}
                          onClick={() => {
                            setIsDropdownOpen(false);
                            onSelectRepoModel(model);
                          }}
                          className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 text-left transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-sky-500/15 text-sky-200'
                              : 'hover:bg-slate-800/90 text-slate-200'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0 flex-1">
                            <FileBox
                              className={`w-4 h-4 shrink-0 ${
                                isSelected ? 'text-sky-400' : 'text-slate-400'
                              }`}
                            />
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-semibold truncate">
                                {model.name}
                              </div>
                              <div className="text-[11px] font-mono-tabular text-slate-400 truncate">
                                {model.fileName}
                                {sizeLabel ? ` • ${sizeLabel}` : ''}
                              </div>
                            </div>
                          </div>

                          {isSelected && (
                            <Check className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                          )}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".glb,.gltf"
            onChange={handleFileChange}
            aria-label="Upload 3D Model File"
            data-testid="file-upload-input"
            className="hidden"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold px-3 py-1.5 text-xs transition-colors cursor-pointer whitespace-nowrap"
          >
            <FolderOpen className="w-3.5 h-3.5 shrink-0" />
            <span>Open 3D Model</span>
          </button>

          <button
            type="button"
            onClick={onCaptureScreenshot}
            data-testid="capture-screenshot-btn"
            className="flex items-center gap-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-medium px-3 py-1.5 text-xs transition-colors cursor-pointer whitespace-nowrap"
          >
            <Camera className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            <span>Capture PNG</span>
          </button>

          <button
            type="button"
            onClick={onResetCamera}
            className="flex items-center gap-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-medium px-3 py-1.5 text-xs transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5 text-slate-300 shrink-0" />
            <span>Reset Camera</span>
          </button>

          <button
            type="button"
            onClick={onResetModel}
            className="flex items-center gap-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-medium px-3 py-1.5 text-xs transition-colors cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5 text-slate-300 shrink-0" />
            <span>Reset Model</span>
          </button>
        </div>
      </header>
    );
  }
);

