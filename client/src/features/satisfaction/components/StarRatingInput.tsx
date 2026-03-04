import type { KeyboardEvent } from 'react';
import { Star, StarFilled } from '@carbon/icons-react';

import { Button } from '@/design-system';

import './StarRatingInput.scss';

interface StarRatingInputProps {
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
  label?: string;
}

const STAR_COUNT = 5;

export const StarRatingInput = ({
  value,
  onChange,
  disabled = false,
  label = 'Rating',
}: StarRatingInputProps) => {
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) {
      return;
    }
    if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
      event.preventDefault();
      onChange(Math.max(1, value - 1));
    }
    if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
      event.preventDefault();
      onChange(Math.min(STAR_COUNT, value + 1));
    }
  };

  return (
    <div className="star-rating" role="group" aria-label={label} onKeyDown={handleKeyDown}>
      {Array.from({ length: STAR_COUNT }).map((_, index) => {
        const ratingValue = index + 1;
        const Icon = ratingValue <= value ? StarFilled : Star;
        return (
          <Button
            key={`rating-${ratingValue}`}
            kind="ghost"
            size="sm"
            hasIconOnly
            renderIcon={Icon}
            iconDescription={`${ratingValue} star`}
            onClick={() => onChange(ratingValue)}
            disabled={disabled}
            className="star-rating__button"
            aria-pressed={ratingValue === value}
            aria-label={`${ratingValue} star${ratingValue > 1 ? 's' : ''}`}
            data-testid={`rating-star-${ratingValue}`}
          />
        );
      })}
    </div>
  );
};
