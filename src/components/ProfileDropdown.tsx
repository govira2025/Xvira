import React, { useState, useRef, useEffect } from 'react';
import { Profile } from '../types';
import { ChevronDown } from 'lucide-react';

interface ProfileDropdownProps {
  value: string;
  onChange: (value: string) => void;
  options: Profile[];
  disabled?: boolean;
}

export default function ProfileDropdown({ value, onChange, options, disabled }: ProfileDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selectedOption = options.find(o => o.id === value) || options[0];

  const getProfileIcon = (type: string) => {
    if (type === 'I' || type === 'H') {
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-slate-500">
          <path d="M4 4h16M12 4v16M4 20h16" />
        </svg>
      );
    } else if (type === 'Angle') {
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-slate-500">
          <path d="M6 4v16h12" />
        </svg>
      );
    } else if (type === 'Plate') {
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-slate-500">
          <rect x="4" y="8" width="16" height="8" />
        </svg>
      );
    } else if (type === 'Box') {
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-slate-500">
          <rect x="5" y="5" width="14" height="14" />
        </svg>
      );
    }
    return null;
  };

  return (
    <div className={`relative ${disabled ? 'opacity-50 pointer-events-none' : ''}`} ref={dropdownRef}>
      <button
        type="button"
        className="w-full border border-slate-200 dark:border-slate-700 rounded-md p-2 text-sm bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 shadow-sm flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-750 transition-colors focus:outline-none focus:ring-2 focus:ring-slate-800 dark:focus:ring-slate-400"
        onClick={() => setIsOpen(!isOpen)}
      >
        <div className="flex items-center gap-2">
          {getProfileIcon(selectedOption?.type || 'I')}
          <span className="font-mono font-medium">{selectedOption?.name}</span>
        </div>
        <ChevronDown className="w-4 h-4 text-slate-400" />
      </button>

      {isOpen && (
        <div className="absolute z-50 mt-1 w-full max-h-60 overflow-y-auto bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md shadow-xl">
          {options.map((opt) => (
            <div
              key={opt.id}
              className={`p-2 flex items-center gap-2 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700 ${value === opt.id ? 'bg-slate-100 dark:bg-slate-700' : ''}`}
              onClick={() => {
                onChange(opt.id);
                setIsOpen(false);
              }}
            >
              {getProfileIcon(opt.type)}
              <span className="font-mono text-sm text-slate-700 dark:text-slate-200">{opt.name}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
