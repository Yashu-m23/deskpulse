import { ComposedModal, ModalBody, ModalHeader, Button } from '@/design-system';

import { StarRatingDisplay } from './StarRatingDisplay';
import type { SatisfactionResponseRow } from '../types';

import './SatisfactionResponseDrawer.scss';

interface SatisfactionResponseDrawerProps {
  open: boolean;
  response: SatisfactionResponseRow | null;
  onClose: () => void;
}

export const SatisfactionResponseDrawer = ({
  open,
  response,
  onClose,
}: SatisfactionResponseDrawerProps) => (
  <ComposedModal
    open={open}
    onClose={onClose}
    size="sm"
    className="satisfaction-drawer"
  >
    <ModalHeader title="Satisfaction response" />
    <ModalBody>
      {response ? (
        <div className="satisfaction-drawer__content">
          <div>
            <p className="satisfaction-drawer__label">Ticket</p>
            <p className="satisfaction-drawer__value">
              {response.ticketNumber} — {response.subject}
            </p>
          </div>
          <div>
            <p className="satisfaction-drawer__label">Assignee</p>
            <p className="satisfaction-drawer__value">{response.assigneeLabel}</p>
          </div>
          <div className="satisfaction-drawer__rating">
            <p className="satisfaction-drawer__label">Rating</p>
            <div className="satisfaction-drawer__stars">
              <StarRatingDisplay value={response.rating} />
              <span>{response.rating.toFixed(1)}</span>
            </div>
          </div>
          <div>
            <p className="satisfaction-drawer__label">Submitted</p>
            <p className="satisfaction-drawer__value">{response.submittedAt}</p>
          </div>
          <div>
            <p className="satisfaction-drawer__label">Comment</p>
            <p className="satisfaction-drawer__value">
              {response.comment ? response.comment : 'No additional comments.'}
            </p>
          </div>
        </div>
      ) : null}
      <div className="satisfaction-drawer__actions">
        <Button kind="ghost" onClick={onClose}>
          Close
        </Button>
      </div>
    </ModalBody>
  </ComposedModal>
);
