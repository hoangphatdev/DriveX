/** v2.0 deposit/escrow, inspection, chat, KYC and funnel contracts — `api-spec.md` §12. */
import type {
  ChatThreadStatus,
  DepositStatus,
  InspectionResult,
  InspectionStatus,
  KycStatus,
  LedgerEventType,
} from '../enums';

export interface CreateDepositRequestDto {
  paymentToken: string;
  idempotencyKey: string;
}

export interface DepositDto {
  id: string;
  listingId: string;
  buyerId: string;
  sellerId: string;
  inspectionId: string | null;
  askingPriceSnapshot: number;
  depositAmount: number;
  status: DepositStatus;
  expiresAt: string;
  gatewayRef: string | null;
  decisionReason: string | null;
  decidedBy: string | null;
  decidedAt: string | null;
  createdAt: string;
}

export interface RefundDepositRequestDto {
  reason: string;
}

export interface DepositDecisionResponseDto {
  id: string;
  status: DepositStatus;
  decidedBy: string;
  decidedAt: string;
  ledgerEntryId: string;
}

export interface LedgerEntryDto {
  id: string;
  depositId: string;
  eventType: LedgerEventType;
  amount: number;
  actorId: string | null;
  reason: string | null;
  gatewayEventId: string | null;
  createdAt: string;
}

export interface CreateInspectionRequestDto {
  depositId: string;
  scheduledAt: string;
}

export interface InspectionDto {
  id: string;
  depositId: string;
  listingId: string;
  buyerId: string;
  sellerId: string;
  externalRef: string | null;
  scheduledAt: string;
  status: InspectionStatus;
  overallResult: InspectionResult | null;
  accidentFound: boolean | null;
  floodFound: boolean | null;
  odoVerified: boolean | null;
  findings: string | null;
  createdAt: string;
}

export interface SubmitInspectionResultRequestDto {
  overallResult: InspectionResult;
  accidentFound: boolean;
  floodFound: boolean;
  odoVerified: boolean;
  findings?: string;
  mediaIds?: string[];
}

export interface ChatThreadDto {
  id: string;
  listingId: string;
  buyerId: string;
  sellerId: string;
  status: ChatThreadStatus;
  lastMessageAt: string | null;
  unreadCount: number;
  createdAt: string;
}

export interface ChatMessageDto {
  id: string;
  threadId: string;
  senderId: string;
  body: string;
  readAt: string | null;
  createdAt: string;
}

export interface KycStatusDto {
  sellerId: string;
  kycStatus: KycStatus;
  submittedAt: string | null;
  decidedBy: string | null;
  decidedAt: string | null;
  decisionReason: string | null;
}

export interface KycDecisionRequestDto {
  decision: 'VERIFIED' | 'REJECTED';
  reason?: string;
}

export interface ListingFunnelMetricsDto {
  listingId: string;
  views: number;
  bookings: number;
  depositsHeld: number;
  depositsReleased: number;
  depositsRefunded: number;
  bookingConversion: number;
  depositConversion: number;
}
