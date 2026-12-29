import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import { asset } from '../services/hosting.ts';

interface Props {
  src: string;
  title: string;
  reversed?: boolean;
  faceUp?: boolean;
  /** Makes the card a button. */
  onClick?: () => void;
  className?: string;
  /** Replaces the spoken name when the card does something of its own. */
  label?: string;
  children?: ReactNode;
}

/** A 2D card with a real back and front. Reversed cards are turned 180 degrees. */
export function CardImage({ src, title, reversed = false, faceUp = true, onClick, className = '', label: spoken, children }: Props) {
  const body = (
    <motion.span
      className="card2d__body"
      initial={false}
      animate={{ rotateY: faceUp ? 0 : 180, rotateZ: reversed ? 180 : 0 }}
      transition={{ type: 'spring', stiffness: 90, damping: 16 }}
    >
      <span className="card2d__face">
        <img src={asset(src)} alt="" loading="lazy" draggable={false} />
        <span className="card2d__title">{title}</span>
      </span>
      <span className="card2d__face card2d__face--back"><img src={asset('/cards/back.svg')} alt="" draggable={false} /></span>
    </motion.span>
  );
  const label = spoken ?? (faceUp ? `${title}${reversed ? ' กลับหัว' : ''}` : 'ไพ่คว่ำ กดเพื่อเปิด');
  return onClick ? (
    <motion.button type="button" className={`card2d ${className}`} aria-label={label} onClick={onClick} whileHover={{ y: -8 }} whileTap={{ scale: 0.94 }}>
      {body}{children}
    </motion.button>
  ) : (
    <span className={`card2d ${className}`} role="img" aria-label={label}>{body}{children}</span>
  );
}
