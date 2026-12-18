import React from 'react';
import { ArrowRight, Clock } from 'lucide-react';
import type { Project } from '../../lib/types';
import { formatUpdatedRelative } from '../../utils/formatters';
import { FolderOpen, Trash, Users } from '../ui/AnimatedIcon';

export interface ProjectCardProps {
  project: Project;
  isOwned: boolean;
  variant: 'grid' | 'list';
  onOpen: (projectId: string) => void;
  onRequestDelete: (target: { id: string; name: string }) => void;
}

/**
 * Reusable project card supporting both Dashboard grid and list layouts.
 */
export function ProjectCard({
  project,
  isOwned,
  variant,
  onOpen,
  onRequestDelete,
}: ProjectCardProps) {
  if (variant === 'list') {
    return (
      <div className="relative bg-bone rounded-xl border border-(--border-subtle) hover:border-amber/40 hover:bg-linen/50 transition-colors duration-150 group flex items-center">
        <button
          type="button"
          onClick={() => onOpen(project._id)}
          aria-label={`Open project ${project.name}`}
          className="flex-1 min-w-0 px-4 py-3 text-left flex items-center justify-between gap-4 cursor-pointer rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-white/4.5 border border-white/8 flex items-center justify-center text-ash group-hover:text-amber transition shrink-0">
              <FolderOpen size={15} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                <h3 className="text-[14px] font-semibold tracking-[-0.015em] text-ink truncate">
                  {project.name}
                </h3>
                <span
                  className={`text-[11px] font-sans font-medium px-2 py-0.5 rounded-md shrink-0 ${
                    isOwned ? 'badge-role-owner' : 'tag-badge'
                  }`}
                >
                  {isOwned ? 'Owner' : 'Shared'}
                </span>
              </div>
              <p className="text-[12px] text-ash truncate mt-0.5">
                {project.description || 'No description'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0 pr-8">
            <span className="font-sans text-[11.5px] tabular-nums text-ash hidden sm:flex items-center gap-1">
              <Clock className="w-3 h-3 text-ash/80" />
              {formatUpdatedRelative(project.updatedAt)}
            </span>
            <span className="text-ink group-hover:text-amber transition flex items-center gap-1 font-medium text-[12px]">
              Open <ArrowRight className="w-3 h-3" />
            </span>
          </div>
        </button>

        {isOwned && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onRequestDelete({ id: project._id, name: project.name });
            }}
            title={`Delete ${project.name}`}
            aria-label={`Delete project ${project.name}`}
            className="absolute right-3 p-1.5 rounded-lg text-ash hover:text-crimson hover:bg-white/6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crimson transition cursor-pointer"
          >
            <Trash size={14} />
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="relative bg-bone rounded-xl border border-(--border-subtle) hover:border-amber/40 hover:bg-linen/50 transition-colors duration-150 group overflow-hidden">
      <button
        type="button"
        onClick={() => onOpen(project._id)}
        aria-label={`Open project ${project.name}`}
        className="w-full h-full p-5 text-left flex flex-col justify-between cursor-pointer rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber"
      >
        <div>
          <div className="flex items-start justify-between mb-3.5 pr-8">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-[9px] bg-white/4.5 border border-white/8 inset-glow flex items-center justify-center text-ash group-hover:text-amber transition shrink-0">
                <FolderOpen size={15} />
              </div>
              <div className="min-w-0">
                <h3 className="text-[14.5px] font-semibold tracking-[-0.015em] text-ink truncate transition">
                  {project.name}
                </h3>
                <span
                  className="font-sans text-[11.5px] tabular-nums text-ash flex items-center gap-1 mt-0.5"
                  title={new Date(project.updatedAt).toLocaleString()}
                >
                  <Clock className="w-3 h-3 text-ash/80" />
                  {formatUpdatedRelative(project.updatedAt)}
                </span>
              </div>
            </div>
          </div>

          <p
            className={`text-[13px] leading-relaxed line-clamp-2 mb-4 min-h-[2.4rem] ${
              project.description ? 'text-driftwood' : 'text-mist'
            }`}
          >
            {project.description || 'No project description.'}
          </p>
        </div>

        <div className="flex items-center justify-between pt-3.5 border-t border-(--border-subtle) text-[11.5px] font-sans text-ash w-full">
          <span
            className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-md ${
              isOwned ? 'badge-role-owner' : 'tag-badge'
            }`}
          >
            <Users size={11} />
            {isOwned ? 'Owner' : 'Shared'}
          </span>
          <span className="text-ink group-hover:text-amber transition flex items-center gap-1 font-medium text-[12px]">
            Open <ArrowRight className="w-3 h-3" />
          </span>
        </div>
      </button>

      {isOwned && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onRequestDelete({ id: project._id, name: project.name });
          }}
          title={`Delete ${project.name}`}
          aria-label={`Delete project ${project.name}`}
          className="absolute top-4 right-4 opacity-70 sm:opacity-0 sm:group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100 p-1.5 rounded-lg text-ash hover:text-crimson hover:bg-white/6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crimson transition cursor-pointer"
        >
          <Trash size={14} />
        </button>
      )}
    </div>
  );
}
