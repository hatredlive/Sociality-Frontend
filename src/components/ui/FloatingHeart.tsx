import { AnimatePresence, motion } from 'framer-motion';
import LikedIconActiveRed from '../../assets/Design System/LikedIcon_ActiveRed.png';

type FloatingHeartProps = {
  isVisible: boolean;
  type?: 'like' | 'unlike';
};

const heartData = [
  { x: -14, endX: -14, endY: -28, delay: 0 },
  { x: 0, endX: 0, endY: -36, delay: 0.06 },
  { x: 14, endX: 14, endY: -28, delay: 0.12 },
];

const FloatingHeart = ({ isVisible }: FloatingHeartProps) => (
  <AnimatePresence>
    {isVisible ? (
      <motion.div
        className="pointer-events-none absolute left-[58%] top-[-6px] z-50 h-[1px] w-[32px] -translate-x-1/2 overflow-visible"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        {heartData.map(({ x, endX, endY, delay }, index) => (
          <motion.img
            key={index}
            src={LikedIconActiveRed}
            alt="Heart"
            className="absolute h-[18px] w-[18px]"
            initial={{ opacity: 0, y: 0, x, scale: 0.75, rotate: 0 }}
            animate={{
              opacity: 1,
              y: endY,
              x: endX,
              scale: 1,
              rotate: index === 1 ? 0 : index === 0 ? -8 : 8,
            }}
            exit={{
              opacity: 0,
              y: endY - 8,
              x: endX,
              scale: 1.05,
              rotate: index === 1 ? 0 : index === 0 ? -8 : 8,
            }}
            transition={{ duration: 0.34, ease: 'easeOut', delay }}
          />
        ))}
      </motion.div>
    ) : null}
  </AnimatePresence>
);

export default FloatingHeart;
