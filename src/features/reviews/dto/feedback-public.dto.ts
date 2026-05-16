export interface FeedbackReplyPublic {
  staff_id: number;
  content: string;
  created_at: Date;
}

export interface FeedbackPublic {
  id: string;
  product_line_id: number;
  rate: number;
  headline?: string;
  content?: string;
  replies: FeedbackReplyPublic[];
  created_at: Date;
  updated_at: Date;
}
