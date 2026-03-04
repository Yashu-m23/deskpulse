export interface SatisfactionSummaryRow {
  id: string;
  assigneeLabel: string;
  averageRating: number;
  totalResponses: number;
}

export interface SatisfactionSurveyForm {
  rating: number;
  comment: string;
}

export interface SatisfactionResponseRow {
  id: string;
  ticketNumber: string;
  subject: string;
  assigneeLabel: string;
  rating: number;
  submittedAt: string;
  comment: string | null;
}
