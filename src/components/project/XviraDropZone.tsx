import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { FolderDown, FileCheck2, AlertCircle } from 'lucide-react';
import { Language } from '../../types';
import { readAndApplyXviraFile } from '../../core/project/projectFileManager';

interface XviraDropZoneProps {
  lang: Language;
}

export function XviraDropZone({ lang }: XviraDropZoneProps) {
  const isRTL = lang === 'fa' || lang === 'ar';
  const [isDragging, setIsDragging] = useState(false);
  const [dragCounter, setDragCounter] = useState(0);

  useEffect(() => {
    const handleDragEnter = (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();

      // Check if dragging files
      if (e.dataTransfer && e.dataTransfer.types.includes('Files')) {
        setDragCounter(prev => prev + 1);
        setIsDragging(true);
      }
    };

    const handleDragLeave = (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setDragCounter(prev => {
        const next = Math.max(0, prev - 1);
        if (next === 0) setIsDragging(false);
        return next;
      });
    };

    const handleDragOver = (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.dataTransfer) {
        e.dataTransfer.dropEffect = 'copy';
      }
    };

    const handleDrop = async (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);
      setDragCounter(0);

      const files = e.dataTransfer?.files;
      if (!files || files.length === 0) return;

      const file = files[0];
      // Process .xvira or json files
      await readAndApplyXviraFile(file, lang);
    };

    window.addEventListener('dragenter', handleDragEnter);
    window.addEventListener('dragleave', handleDragLeave);
    window.addEventListener('dragover', handleDragOver);
    window.addEventListener('drop', handleDrop);

    return () => {
      window.removeEventListener('dragenter', handleDragEnter);
      window.removeEventListener('dragleave', handleDragLeave);
      window.removeEventListener('dragover', handleDragOver);
      window.removeEventListener('drop', handleDrop);
    };
  }, [lang]);

  return (
    <AnimatePresence>
      {isDragging && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          className="fixed inset-0 z-[9999] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-6 select-none pointer-events-none"
          dir={isRTL ? 'rtl' : 'ltr'}
        >
          <motion.div
            initial={{ scale: 0.9, y: 15 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.9, y: 15 }}
            className="max-w-md w-full bg-slate-900 border-2 border-dashed border-amber-400/80 rounded-3xl p-8 flex flex-col items-center text-center shadow-2xl shadow-amber-500/20"
          >
            <div className="w-20 h-20 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 mb-5 animate-bounce">
              <FolderDown className="w-10 h-10" />
            </div>

            <h3 className="text-xl font-black text-white mb-2">
              {lang === 'fa' ? 'بارگذاری فایل پروژه (.xvira)' : 'Open Project (.xvira)'}
            </h3>

            <p className="text-xs text-slate-300 leading-relaxed max-w-xs">
              {lang === 'fa'
                ? 'فایل پروژه سازه (.xvira) را اینجا رها کنید تا تمام اتصالات و مشخصات به صورت خودکار بازخوانی شوند.'
                : 'Drop your .xvira project file here to restore all connections and engineering specifications.'}
            </p>

            <div className="mt-6 px-4 py-2 rounded-xl bg-slate-800/80 border border-slate-700 text-[11px] font-mono font-bold text-amber-400/90 flex items-center gap-2">
              <FileCheck2 className="w-4 h-4 text-emerald-400" />
              <span>*.xvira / *.json</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
