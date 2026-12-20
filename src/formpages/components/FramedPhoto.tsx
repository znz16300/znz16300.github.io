import { cn } from '@/lib/utils';
import type { FormPhoto } from '../types';
import { PhotoImg } from './PhotoImg';

interface Props {
  photo: FormPhoto;
  onClick?: () => void;
  eager?: boolean;
  className?: string;
}

/**
 * Велике фото в рамці 16:9. Портрети й скани не обрізаються: фото вписується повністю,
 * а вільні поля заповнює його розмита копія.
 */
export function FramedPhoto({ photo, onClick, eager, className }: Props) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Відкрити фото"
      className={cn(
        'group relative block aspect-video w-full cursor-zoom-in overflow-hidden rounded-2xl bg-gray-900 shadow-lg focus-visible:ring-4 focus-visible:ring-blue-400',
        className,
      )}
    >
      <PhotoImg
        photo={photo}
        size={400}
        eager={eager}
        aria-hidden
        className="absolute inset-0 h-full w-full scale-125 object-cover opacity-60 blur-2xl"
      />
      <PhotoImg
        photo={photo}
        size={1400}
        eager={eager}
        className="relative h-full w-full object-contain transition duration-500 group-hover:scale-[1.02]"
      />
    </button>
  );
}
