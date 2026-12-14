/** v1.1 stale/fraud reporting contracts — `docs/architecture/api-spec.md` §10. */
import type {
  ListingStatus,
  ReportReasonCategory,
  ReportResolutionAction,
  ReportStatus,
} from '../enums';

export interface CreateReportRequestDto {
  reasonCategory: ReportReasonCategory;
  note?: string;
}

export interface ReportSummaryDto {
  id: string;
  listingId: string;
  reasonCategory: ReportReasonCategory;
  note: string | null;
  status: ReportStatus;
  createdAt: string;
  /** Hours elapsed since submission, used by the 24h SLA indicator. */
  slaHours: number;
}

export interface ReportListingPreviewDto {
  id: string;
  title: string;
  askingPrice: number;
  status: ListingStatus;
  reasonCategory: ReportReasonCategory;
}

export interface ReportDetailDto extends ReportSummaryDto {
  reporterId: string;
  listing: ReportListingPreviewDto;
  resolutionAction: ReportResolutionAction | null;
  resolutionReason: string | null;
  resolvedBy: string | null;
  resolvedAt: string | null;
}

export interface ResolveReportRequestDto {
  action: ReportResolutionAction;
  /** Mandatory when action === 'REJECT' (`BR-05`). */
  reason?: string;
}

export interface ResolveReportResponseDto {
  id: string;
  status: ReportStatus;
  resolutionAction: ReportResolutionAction;
  resolvedBy: string;
  resolvedAt: string;
  listingStatus: ListingStatus | null;
}
