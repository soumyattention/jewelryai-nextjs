'use client';

import { useRef } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Play } from 'lucide-react';
import type { WorkflowDefinition } from '../../lib/workflows/types';

export function WorkflowCard({ workflow }: { workflow: WorkflowDefinition }) {
  const videoRef = useRef<HTMLVideoElement>(null);

  return (
    <Link href={`/suite/workflows/${workflow.id}`}>
      <motion.div
        className="suite-card group relative aspect-[3/4] overflow-hidden p-0"
        whileHover={{ y: -3 }}
        whileTap={{ scale: 0.98 }}
        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
        onMouseEnter={() => videoRef.current?.play()}
        onMouseLeave={() => {
          if (videoRef.current) {
            videoRef.current.pause();
            videoRef.current.currentTime = 0;
          }
        }}
      >
        <video
          ref={videoRef}
          src={workflow.previewVideoUrl}
          muted
          loop
          playsInline
          preload="none"
          className="h-full w-full object-cover"
        />

        <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/80 via-black/10 to-transparent p-4">
          <span
            className="mb-1.5 w-fit rounded-full px-2 py-0.5 text-[11px] font-medium text-white"
            style={{ background: 'rgba(255,255,255,0.16)', backdropFilter: 'blur(8px)' }}
          >
            {workflow.category}
          </span>
          <h3 className="text-[15px] font-semibold text-white">{workflow.title}</h3>
          <p className="mt-0.5 line-clamp-2 text-[12px] text-white/70">{workflow.description}</p>
        </div>

        <div className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/20 opacity-0 backdrop-blur-md transition-opacity group-hover:opacity-100">
          <Play className="h-3.5 w-3.5 fill-white text-white" />
        </div>
      </motion.div>
    </Link>
  );
}
