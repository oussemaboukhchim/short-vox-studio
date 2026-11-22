import {evolvePath} from '@remotion/paths';
import type {ComponentPropsWithoutRef} from 'react';

type PathRevealProps = Omit<ComponentPropsWithoutRef<'path'>, 'd' | 'strokeDasharray' | 'strokeDashoffset'> & {
  d: string;
  progress: number;
};

export const PathReveal = ({d, progress, ...style}: PathRevealProps) => (
  <path d={d} fill="none" {...style} {...evolvePath(Math.max(0, Math.min(1, progress)), d)} />
);
