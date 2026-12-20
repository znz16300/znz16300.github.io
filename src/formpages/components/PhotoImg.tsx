import type { ImgHTMLAttributes } from 'react';
import { LazyImage } from '@/components/common/LazyImage';
import { photoFallback, photoSrc } from '../photos';
import type { FormPhoto } from '../types';

interface Props extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  photo: FormPhoto;
  /** ширина зменшеної копії в пікселях (з запасом під Retina) */
  size?: number;
  eager?: boolean;
}

/** Фото з Google Диска: вантажиться ліниво, у потрібному розмірі, з двома запасними посиланнями. */
export function PhotoImg({ photo, size = 640, eager, alt = '', ...rest }: Props) {
  return (
    <LazyImage
      src={photoSrc(photo)}
      size={size}
      eager={eager}
      fallback={photoFallback(photo, size)}
      alt={alt}
      {...rest}
    />
  );
}
