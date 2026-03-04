import { InlineLoading, InlineNotification, TextArea, Button, Tile } from '@/design-system';
import type { TicketRead } from '@/api/tickets';

import { TicketHeader } from '@/features/employee-tickets/components';
import { StarRatingInput } from './StarRatingInput';
import { StarRatingDisplay } from './StarRatingDisplay';

import './SatisfactionSurveyView.scss';

interface SatisfactionSurveyViewProps {
  ticket?: TicketRead | null;
  isLoading: boolean;
  error?: string | null;
  rating: number;
  comment: string;
  onRatingChange: (value: number) => void;
  onCommentChange: (value: string) => void;
  onSubmit: () => void;
  isSubmitting: boolean;
  submitError?: string | null;
  submitSuccess: boolean;
  isFormDisabled: boolean;
  eligibilityMessage?: string | null;
  onBack: () => void;
  maxCommentLength: number;
}

export const SatisfactionSurveyView = ({
  ticket,
  isLoading,
  error,
  rating,
  comment,
  onRatingChange,
  onCommentChange,
  onSubmit,
  isSubmitting,
  submitError,
  submitSuccess,
  isFormDisabled,
  eligibilityMessage,
  onBack,
  maxCommentLength,
}: SatisfactionSurveyViewProps) => {
  if (isLoading && !ticket) {
    return <InlineLoading status="active" description="Loading ticket" />;
  }

  if (error) {
    return (
      <InlineNotification kind="error" title="Unable to load ticket" subtitle={error} lowContrast />
    );
  }

  if (!ticket) {
    return null;
  }

  return (
    <div className="satisfaction-survey">
      <TicketHeader ticket={ticket} onBack={onBack} />

      <Tile className="satisfaction-survey__card">
        <div className="satisfaction-survey__header">
          <h2>Rate your support experience</h2>
          <p>Share feedback to help us improve our service.</p>
        </div>

        {eligibilityMessage ? (
          <InlineNotification
            kind="warning"
            title="Survey unavailable"
            subtitle={eligibilityMessage}
            lowContrast
          />
        ) : null}

        {submitError ? (
          <InlineNotification
            kind="error"
            title="Unable to submit survey"
            subtitle={submitError}
            lowContrast
          />
        ) : null}

        {submitSuccess ? (
          <div className="satisfaction-survey__success">
            <StarRatingDisplay value={rating} />
            <h3>Thanks for your feedback!</h3>
          </div>
        ) : null}

        <div className="satisfaction-survey__form">
          <div className="satisfaction-survey__rating">
            <span className="satisfaction-survey__label">Your rating</span>
            <StarRatingInput
              value={rating}
              onChange={onRatingChange}
              disabled={isFormDisabled}
              label="Support rating"
            />
          </div>

          <TextArea
            id="satisfaction-comment"
            labelText="Additional comments (optional)"
            value={comment}
            maxLength={maxCommentLength}
            helperText={`${comment.length}/${maxCommentLength} characters`}
            onChange={event => onCommentChange(event.target.value)}
            disabled={isFormDisabled}
          />
        </div>

        <div className="satisfaction-survey__actions">
          <Button
            onClick={onSubmit}
            disabled={isFormDisabled || rating < 1 || isSubmitting}
          >
            Submit feedback
          </Button>
        </div>
      </Tile>
    </div>
  );
};
