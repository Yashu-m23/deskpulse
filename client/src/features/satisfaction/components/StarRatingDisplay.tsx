import { Star, StarFilled, StarHalf } from '@carbon/icons-react';

import './StarRatingDisplay.scss';

interface StarRatingDisplayProps {
  value: number;
  max?: number;
}

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

export const StarRatingDisplay = ({ value, max = 5 }: StarRatingDisplayProps) => {
  const normalized = clamp(value, 0, max);

  return (
    <div className="star-rating-display" aria-label={`Average rating ${normalized.toFixed(1)}`}>
      {Array.from({ length: max }).map((_, index) => {
        const starValue = index + 1;
        let Icon = Star;
        if (normalized >= starValue) {
          Icon = StarFilled;
        } else if (normalized >= starValue - 0.5) {
          Icon = StarHalf;
        }
        return <Icon key={`avg-star-${starValue}`} size={16} />;
      })}
    </div>
  );
};
