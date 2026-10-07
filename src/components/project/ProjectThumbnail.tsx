import React, { useState, useMemo } from 'react';
import { generateConnectionThumbnailSvg } from '../../utils/projectThumbnailGenerator';
import { Maximize2, X, Eye } from 'lucide-react';

interface ProjectThumbnailProps {
  thumbnailSvg?: string | null;
  inputData?: any;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  showCategoryBadge?: boolean;
  altText?: string;
  enablePreviewModal?: boolean;
  onClick?: () => void;
}

export const ProjectThumbnail: React.FC<ProjectThumbnailProps> = ({
  thumbnailSvg,
  inputData,
  className = '',
  size = 'md',
  altText = 'Connection Blueprint Thumbnail',
  enablePreviewModal = false,
  onClick
}) => {
  const [showFullModal, setShowFullModal] = useState(false);

  // Use provided SVG string or compute on the fly from inputData
  const svgContent = useMemo(() => {
    if (thumbnailSvg && thumbnailSvg.trim().startsWith('<svg')) {
      return thumbnailSvg;
    }
    return generateConnectionThumbnailSvg(inputData || {});
  }, [thumbnailSvg, inputData]);

  const sizeClasses = {
    sm: 'w-24 h-16',
    md: 'w-36 h-24 sm:w-44 sm:h-28',
    lg: 'w-full h-36 sm:h-44'
  }[size];

  const handleZoomClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowFullModal(true);
  };

  return (
    <>
      <div 
        className={`group relative overflow-hidden rounded-lg bg-slate-950 border border-slate-700/80 shadow-inner flex items-center justify-center cursor-pointer transition-all duration-200 hover:border-sky-500/80 hover:shadow-sky-500/10 ${sizeClasses} ${className}`}
        onClick={onClick}
        title={altText}
      >
        {/* Render Vector SVG Blueprint */}
        <div 
          className="w-full h-full flex items-center justify-center pointer-events-none [&>svg]:w-full [&>svg]:h-full [&>svg]:object-contain"
          dangerouslySetInnerHTML={{ __html: svgContent }} 
        />

        {/* Hover Blueprint Overlay with subtle grid lighting */}
        <div className="absolute inset-0 bg-sky-500/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />

        {/* Zoom Quick Action */}
        {enablePreviewModal && (
          <button
            type="button"
            onClick={handleZoomClick}
            className="absolute top-1.5 right-1.5 p-1 rounded-md bg-slate-900/80 text-slate-300 opacity-0 group-hover:opacity-100 hover:bg-sky-600 hover:text-white transition-all shadow-sm"
            title="بزرگ‌نمایی پیش‌نمایش"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Expanded SVG Blueprint Modal */}
      {showFullModal && (
        <div 
          className="fixed inset-0 z-[100] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setShowFullModal(false)}
        >
          <div 
            className="bg-slate-900 border border-slate-700 rounded-2xl p-4 shadow-2xl max-w-lg w-full flex flex-col gap-3 relative animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="text-xs font-mono font-bold tracking-wider text-sky-400 uppercase flex items-center gap-1.5">
                <Eye className="w-4 h-4" />
                Engineering Blueprint Preview
              </span>
              <button 
                onClick={() => setShowFullModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div 
              className="w-full aspect-[4/3] rounded-xl overflow-hidden bg-slate-950 flex items-center justify-center border border-slate-800 p-2 [&>svg]:w-full [&>svg]:h-full"
              dangerouslySetInnerHTML={{ __html: svgContent }}
            />

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setShowFullModal(false)}
                className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white transition-colors"
              >
                بستن (Close)
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
