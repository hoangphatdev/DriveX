import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, type ListingStatus } from '@prisma/client';
import {
  PUBLIC_LISTING_STATUSES,
  type ReportDetailDto,
  type ReportResolutionAction,
  type ReportStatus,
  type ReportSummaryDto,
  type ResolveReportResponseDto,
} from '@drivex/shared';
import { PaginatedResult, paginate } from '../../common/http/paginated';
import { PrismaService } from '../../common/prisma/prisma.service';
import type { CreateReportDto, ResolveReportDto } from './reports.dto';

const PUBLIC = PUBLIC_LISTING_STATUSES as readonly string[];
const HOUR_MS = 60 * 60 * 1000;

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  /** `BR-14`: one OPEN report per buyer + listing, enforced by the partial unique index. */
  async submit(
    reporterId: string,
    listingId: string,
    dto: CreateReportDto,
  ): Promise<ReportSummaryDto> {
    const listing = await this.prisma.carListing.findUnique({
      where: { id: listingId },
      select: { id: true, status: true },
    });
    if (!listing || !PUBLIC.includes(listing.status)) {
      throw new NotFoundException({
        code: 'LISTING_NOT_PUBLIC',
        message: 'Only public vehicles can be reported.',
      });
    }

    try {
      const report = await this.prisma.listingReport.create({
        data: {
          reporterId,
          listingId,
          reasonCategory: dto.reasonCategory,
          note: dto.note?.trim() || null,
        },
      });
      return this.toSummary(report);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException({
          code: 'DUPLICATE_OPEN_REPORT',
          message: 'You already have an open report for this vehicle.',
        });
      }
      throw error;
    }
  }

  async list(
    status: ReportStatus,
    page: number,
    limit: number,
  ): Promise<PaginatedResult<ReportSummaryDto>> {
    const [rows, total] = await Promise.all([
      this.prisma.listingReport.findMany({
        where: { status },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.listingReport.count({ where: { status } }),
    ]);
    return paginate(rows.map((row) => this.toSummary(row)), total, page, limit);
  }

  async getById(id: string): Promise<ReportDetailDto> {
    const report = await this.prisma.listingReport.findUnique({
      where: { id },
      include: {
        listing: {
          select: {
            id: true,
            title: true,
            askingPrice: true,
            status: true,
          },
        },
      },
    });
    if (!report) {
      throw new NotFoundException({ code: 'REPORT_NOT_FOUND', message: 'Report was not found.' });
    }

    return {
      ...this.toSummary(report),
      reporterId: report.reporterId,
      listing: {
        id: report.listing.id,
        title: report.listing.title,
        askingPrice: Number(report.listing.askingPrice),
        status: report.listing.status,
        reasonCategory: report.reasonCategory,
      },
      resolutionAction: report.resolutionAction,
      resolutionReason: report.resolutionReason,
      resolvedBy: report.resolvedBy,
      resolvedAt: report.resolvedAt?.toISOString() ?? null,
    };
  }

  /** `BR-15`: lock the report, reuse listing transitions, persist the audit trail. */
  async resolve(
    reportId: string,
    adminId: string,
    dto: ResolveReportDto,
  ): Promise<ResolveReportResponseDto> {
    const reason = dto.reason?.trim() ?? '';
    if (dto.action === 'REJECT' && !reason) {
      throw new BadRequestException({
        code: 'REASON_REQUIRED',
        message: 'A non-empty reason is required when rejecting a listing.',
      });
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM listing_reports WHERE id = ${reportId}::uuid FOR UPDATE`;
      const report = await tx.listingReport.findUnique({ where: { id: reportId } });
      if (!report) {
        throw new NotFoundException({ code: 'REPORT_NOT_FOUND', message: 'Report was not found.' });
      }
      if (report.status === 'RESOLVED') {
        throw new ConflictException({
          code: 'REPORT_ALREADY_RESOLVED',
          message: 'Report is already resolved.',
        });
      }

      let listingStatus: ListingStatus | null = null;
      if (dto.action !== 'DISMISS') {
        const listing = await tx.carListing.findUnique({
          where: { id: report.listingId },
          select: { id: true },
        });
        if (!listing) {
          throw new NotFoundException({ code: 'LISTING_NOT_FOUND', message: 'Listing was not found.' });
        }

        listingStatus = dto.action === 'REQUEUE' ? 'PENDING_APPROVAL' : 'REJECTED';
        await tx.carListing.update({
          where: { id: report.listingId },
          data:
            dto.action === 'REQUEUE'
              ? { status: 'PENDING_APPROVAL', rejectionReason: null }
              : { status: 'REJECTED', rejectionReason: reason },
        });
      }

      const now = new Date();
      const updated = await tx.listingReport.update({
        where: { id: reportId },
        data: {
          status: 'RESOLVED',
          resolutionAction: dto.action as ReportResolutionAction,
          resolutionReason: reason || null,
          resolvedBy: adminId,
          resolvedAt: now,
        },
      });

      return {
        id: updated.id,
        status: updated.status,
        resolutionAction: updated.resolutionAction as ReportResolutionAction,
        resolvedBy: adminId,
        resolvedAt: now.toISOString(),
        listingStatus,
      };
    });
  }

  private toSummary(report: {
    id: string;
    listingId: string;
    reasonCategory: ReportSummaryDto['reasonCategory'];
    note: string | null;
    status: ReportStatus;
    createdAt: Date;
  }): ReportSummaryDto {
    return {
      id: report.id,
      listingId: report.listingId,
      reasonCategory: report.reasonCategory,
      note: report.note,
      status: report.status,
      createdAt: report.createdAt.toISOString(),
      slaHours: Math.max(0, Math.round(((Date.now() - report.createdAt.getTime()) / HOUR_MS) * 10) / 10),
    };
  }
}
