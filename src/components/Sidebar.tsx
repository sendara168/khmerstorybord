import React, { useRef } from 'react';
import {
  Clapperboard,
  Plus,
  Settings,
  Trash2,
  Upload,
  Film,
  BookOpen,
  Clock,
  UserPlus,
  User,
  X,
} from 'lucide-react';
import type { AiProviderId, ProjectSummary } from '../types/storyboard';
import type { RegisteredProfile } from './RegisterModal';
import { formatClock } from '../utils/exporters';

interface SidebarProps {
  projects: ProjectSummary[];
  activeView: 'creator' | 'project';
  selectedProjectId: string | null;
  provider: AiProviderId;
  isAiReady: boolean;
  registeredProfile?: RegisteredProfile | null;
  onSelectCreator: () => void;
  onSelectProject: (id: string) => void;
  onDeleteProject: (id: string) => void;
  onImportJson: (file: File) => void;
  onOpenSettings: () => void;
  onOpenRegister: () => void;
  onClearProfile: () => void;
}

const PROVIDER_SHORT: Record<AiProviderId, string> = {
  ollama: 'Ollama (Offline)',
  openrouter: 'OpenRouter',
  groq: 'Groq Cloud',
  gemini: 'Gemini API',
  openai: 'OpenAI / Local',
};

export const Sidebar: React.FC<SidebarProps> = ({
  projects,
  activeView,
  selectedProjectId,
  provider,
  isAiReady,
  registeredProfile,
  onSelectCreator,
  onSelectProject,
  onDeleteProject,
  onImportJson,
  onOpenSettings,
  onOpenRegister,
  onClearProfile,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="brand-icon">
          <Clapperboard size={20} />
        </div>
        <div>
          <div className="brand-title">Khmer Storyboard</div>
          <div className="brand-sub">2D Educational Studio</div>
        </div>
      </div>

      <div className="sidebar-actions">
        <button
          className={`btn-create-new ${activeView === 'creator' ? 'active' : ''}`}
          onClick={onSelectCreator}
        >
          <Plus size={18} />
          <span>បង្កើតវីដេអូថ្មី (New Topic)</span>
        </button>

        <button
          className="btn-sidebar-ghost"
          onClick={() => fileInputRef.current?.click()}
          title="នាំចូលឯកសារ Storyboard JSON"
        >
          <Upload size={15} />
          <span>នាំចូល JSON</span>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          style={{ display: 'none' }}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              onImportJson(file);
              e.target.value = '';
            }
          }}
        />
      </div>

      <div className="sidebar-section-label">
        <BookOpen size={13} />
        <span>បណ្ណាល័យ Storyboard ({projects.length})</span>
      </div>

      <div className="project-list">
        {projects.length === 0 ? (
          <div className="empty-sidebar">
            មិនទាន់មានគម្រោងទេ។ ចុច «បង្កើតវីដេអូថ្មី» ដើម្បីចាប់ផ្ដើម។
          </div>
        ) : (
          projects.map((proj) => {
            const isSelected = activeView === 'project' && selectedProjectId === proj.id;
            return (
              <div
                key={proj.id}
                className={`project-item ${isSelected ? 'selected' : ''}`}
                onClick={() => onSelectProject(proj.id)}
              >
                <div className="project-item-top">
                  <span className="project-item-title">{proj.videoTitle}</span>
                  <button
                    className="btn-icon-danger"
                    title="លុបគម្រោង"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteProject(proj.id);
                    }}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
                <div className="project-item-meta">
                  <span>
                    <Film size={12} /> {proj.sceneCount} ឈុត
                  </span>
                  <span>
                    <Clock size={12} /> {formatClock(proj.totalSeconds)}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="sidebar-footer">
        <button className="btn-settings" onClick={onOpenSettings}>
          <Settings size={16} />
          <span>AI: {PROVIDER_SHORT[provider] || provider}</span>
          <span className={`status-dot ${isAiReady ? 'connected' : ''}`} />
        </button>

        {registeredProfile ? (
          <div className="sidebar-profile-pill">
            <button
              type="button"
              className="sidebar-profile-main"
              onClick={onOpenRegister}
              title={`${registeredProfile.email} (${registeredProfile.provider})`}
            >
              <span className={`sidebar-profile-avatar ${registeredProfile.provider}`}>
                <User size={13} />
              </span>
              <span className="sidebar-profile-text">
                <strong>{registeredProfile.fullName}</strong>
                <small>
                  {registeredProfile.provider === 'facebook' ? 'Facebook' : 'Gmail'}
                </small>
              </span>
            </button>
            <button
              type="button"
              className="sidebar-profile-clear"
              onClick={onClearProfile}
              title="សម្អាតព័ត៌មានគណនី"
            >
              <X size={13} />
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="btn-register-sidebar"
            onClick={onOpenRegister}
          >
            <UserPlus size={16} />
            <span>ចុះឈ្មោះ (Gmail / Facebook)</span>
          </button>
        )}
      </div>
    </aside>
  );
};
