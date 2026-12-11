import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  isValidVietnamesePhone,
  type AppointmentDto,
  type AppointmentSlot,
  type AppointmentTransitionDto,
} from '@drivex/shared';
import { PaginatedResult, paginate } from '../../common/http/paginated';
import { PrismaService } from '../../common/prisma/prisma.service';
import {
  STORAGE_SERVICE,
  type StorageService,
} from '../../common/storage/storage.interface';
import type {
  BuyerAppointmentsQueryDto,
  CreateAppointmentDto,
  SellerAppointmentsQueryDto,
} from './bookings.dto';

const SLOT_START_HOUR: Record<AppointmentSlot, { hour: number; minute: number }> = {
  SLOT_09_00_10_30: { hour: 9, minute: 0 },
  SLOT_14_00_15_30: { hour: 14, minute: 0 },
  SLOT_16_00_17_30: { hour: 16, minute: 0 },
};

const APPOINTMENT_INCLUDE = {
  listing: {
    select: {
      id: true,
      title: true,
      status: true,
      askingPrice: true,
      manufacturingYear: true,
      province: { select: { name: true } },
      images: {
        orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }],
        take: 1,
        select: { media: { select: { storageKey: true } } },
      },
    },
  },
  seller: {
    select: {
      id: true,
      fullName: true,
      phone: true,
      sellerProfile: {
        select: {
          sellerType: true,
          showroomName: true,
          showroomAddress: true,
        },
      },
    },
  },
} satisfies Prisma.TestDriveAppointmentInclude;

type AppointmentWithRelations = Prisma.TestDriveAppointmentGetPayload<{
  include: typeof APPOINTMENT_INCLUDE;
}>;

/** Returns UTC epoch ms for a YYYY-MM-DD + slot in `Asia/Ho_Chi_Minh` (UTC+7). */
export function slotStartEpochMs(scheduledDate: string, slot: AppointmentSlot): number {
  const { hour, minute } = SLOT_START_HOUR[slot];
  const hh = String(hour).padStart(2, '0');
  const mm = String(minute).padStart(2, '0');
  return Date.parse(`${scheduledDate}T${hh}:${mm}:00+07:00`);
}

@Injectable()
export class BookingsService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(STORAGE_SERVICE) private readonly storage: StorageService,
  ) {}

  async create(
    buyerId: string,
    listingId: string,
    dto: CreateAppointmentDto,
  ): Promise<AppointmentDto> {
    const phone = dto.buyerPhone.trim();
    if (!isValidVietnamesePhone(phone)) {
      throw new BadRequestException({
        code: 'INVALID_PHONE',
        message: 'Please provide a valid Vietnamese phone number.',
      });
    }

    const slotMs = slotStartEpochMs(dto.scheduledDate, dto.timeSlot);
    if (Number.isNaN(slotMs) || slotMs <= Date.now()) {
      throw new BadRequestException({
        code: 'PAST_DATE_NOT_ALLOWED',
        message: 'Appointment date and time slot must be in the future.',
      });
    }

    try {
      const created = await this.prisma.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT id FROM car_listings WHERE id = ${listingId}::uuid FOR UPDATE`;

        const listing = await tx.carListing.findUnique({
          where: { id: listingId },
          select: { id: true, sellerId: true, status: true },
        });

        if (!listing) {
          throw new NotFoundException({
            code: 'LISTING_NOT_FOUND',
            message: 'Listing was not found.',
          });
        }

        if (listing.status !== 'AVAILABLE') {
          throw new ConflictException({
            code: 'CAR_NOT_AVAILABLE',
            message: 'Appointments can only be booked for available vehicles.',
          });
        }

        return tx.testDriveAppointment.create({
          data: {
            listingId: listing.id,
            buyerId,
            sellerId: listing.sellerId,
            scheduledDate: new Date(`${dto.scheduledDate}T00:00:00.000Z`),
            timeSlot: dto.timeSlot,
            buyerName: dto.buyerName.trim(),
            buyerPhone: phone,
            note: dto.note?.trim() || null,
            status: 'PENDING',
          },
          include: APPOINTMENT_INCLUDE,
        });
      });

      return this.toDto(created);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException({
          code: 'DUPLICATE_ACTIVE_BOOKING',
          message: 'You already have an active appointment for this vehicle.',
        });
      }
      throw error;
    }
  }

  async listBuyerAppointments(
    buyerId: string,
    query: BuyerAppointmentsQueryDto,
  ): Promise<PaginatedResult<AppointmentDto>> {
    const where: Prisma.TestDriveAppointmentWhereInput = {
      buyerId,
      ...(query.status ? { status: query.status } : {}),
    };

    const [total, rows] = await this.prisma.$transaction([
      this.prisma.testDriveAppointment.count({ where }),
      this.prisma.testDriveAppointment.findMany({
        where,
        include: APPOINTMENT_INCLUDE,
        orderBy: [{ scheduledDate: 'desc' }, { createdAt: 'desc' }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
    ]);

    return paginate(
      rows.map((row) => this.toDto(row)),
      total,
      query.page,
      query.limit,
    );
  }

  async listSellerAppointments(
    sellerId: string,
    query: SellerAppointmentsQueryDto,
  ): Promise<PaginatedResult<AppointmentDto>> {
    const where: Prisma.TestDriveAppointmentWhereInput = {
      sellerId,
      ...(query.status ? { status: query.status } : {}),
      ...(query.date
        ? { scheduledDate: new Date(`${query.date}T00:00:00.000Z`) }
        : {}),
    };

    const [total, rows] = await this.prisma.$transaction([
      this.prisma.testDriveAppointment.count({ where }),
      this.prisma.testDriveAppointment.findMany({
        where,
        include: APPOINTMENT_INCLUDE,
        orderBy: [{ scheduledDate: 'asc' }, { createdAt: 'desc' }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
    ]);

    return paginate(
      rows.map((row) => this.toDto(row)),
      total,
      query.page,
      query.limit,
    );
  }

  async cancelByBuyer(buyerId: string, appointmentId: string): Promise<AppointmentTransitionDto> {
    const appointment = await this.findOrThrow(appointmentId);
    if (appointment.buyerId !== buyerId) {
      throw new ForbiddenException({
        code: 'NOT_RESOURCE_OWNER',
        message: 'You do not own this appointment.',
      });
    }

    if (appointment.status !== 'PENDING' && appointment.status !== 'CONFIRMED') {
      throw new ConflictException({
        code: 'INVALID_APPOINTMENT_STATE',
        message: 'Only pending or confirmed appointments can be cancelled.',
      });
    }

    const updated = await this.prisma.testDriveAppointment.update({
      where: { id: appointmentId },
      data: {
        status: 'CANCELLED',
        cancellationReason: 'Cancelled by Buyer',
        cancelledBy: 'BUYER',
      },
    });

    return {
      id: updated.id,
      status: updated.status,
      cancellationReason: updated.cancellationReason,
      cancelledBy: updated.cancelledBy,
    };
  }

  async confirm(sellerId: string, appointmentId: string): Promise<AppointmentTransitionDto> {
    const appointment = await this.findOrThrow(appointmentId);
    if (appointment.sellerId !== sellerId) {
      throw new ForbiddenException({
        code: 'NOT_RESOURCE_OWNER',
        message: 'You do not own this appointment.',
      });
    }

    if (appointment.status !== 'PENDING') {
      throw new ConflictException({
        code: 'INVALID_APPOINTMENT_STATE',
        message: 'Only pending appointments can be confirmed.',
      });
    }

    const listing = await this.prisma.carListing.findUnique({
      where: { id: appointment.listingId },
      select: { status: true },
    });

    if (listing?.status === 'SOLD') {
      throw new ConflictException({
        code: 'CAR_NOT_AVAILABLE',
        message: 'Cannot confirm an appointment for a sold vehicle.',
      });
    }

    const updated = await this.prisma.testDriveAppointment.update({
      where: { id: appointmentId },
      data: {
        status: 'CONFIRMED',
        confirmedAt: new Date(),
      },
    });

    return {
      id: updated.id,
      status: updated.status,
      confirmedAt: updated.confirmedAt?.toISOString() ?? null,
    };
  }

  async decline(
    sellerId: string,
    appointmentId: string,
    reason?: string,
  ): Promise<AppointmentTransitionDto> {
    const trimmed = reason?.trim() ?? '';
    if (!trimmed) {
      throw new BadRequestException({
        code: 'REASON_REQUIRED',
        message: 'A non-empty decline reason is required.',
      });
    }

    const appointment = await this.findOrThrow(appointmentId);
    if (appointment.sellerId !== sellerId) {
      throw new ForbiddenException({
        code: 'NOT_RESOURCE_OWNER',
        message: 'You do not own this appointment.',
      });
    }

    if (appointment.status !== 'PENDING') {
      throw new ConflictException({
        code: 'INVALID_APPOINTMENT_STATE',
        message: 'Only pending appointments can be declined.',
      });
    }

    const updated = await this.prisma.testDriveAppointment.update({
      where: { id: appointmentId },
      data: {
        status: 'DECLINED',
        declineReason: trimmed,
      },
    });

    return {
      id: updated.id,
      status: updated.status,
      declineReason: updated.declineReason,
    };
  }

  async complete(sellerId: string, appointmentId: string): Promise<AppointmentTransitionDto> {
    const appointment = await this.findOrThrow(appointmentId);
    if (appointment.sellerId !== sellerId) {
      throw new ForbiddenException({
        code: 'NOT_RESOURCE_OWNER',
        message: 'You do not own this appointment.',
      });
    }

    if (appointment.status !== 'CONFIRMED') {
      throw new ConflictException({
        code: 'INVALID_APPOINTMENT_STATE',
        message: 'Only confirmed appointments can be marked completed.',
      });
    }

    const updated = await this.prisma.testDriveAppointment.update({
      where: { id: appointmentId },
      data: {
        status: 'COMPLETED',
        completedAt: new Date(),
      },
    });

    return {
      id: updated.id,
      status: updated.status,
      completedAt: updated.completedAt?.toISOString() ?? null,
    };
  }

  private async findOrThrow(appointmentId: string) {
    const appointment = await this.prisma.testDriveAppointment.findUnique({
      where: { id: appointmentId },
    });

    if (!appointment) {
      throw new NotFoundException({
        code: 'APPOINTMENT_NOT_FOUND',
        message: 'Appointment was not found.',
      });
    }

    return appointment;
  }

  private toDto(row: AppointmentWithRelations): AppointmentDto {
    const primaryKey = row.listing.images[0]?.media.storageKey ?? null;
    return {
      id: row.id,
      listingId: row.listingId,
      buyerId: row.buyerId,
      sellerId: row.sellerId,
      status: row.status,
      scheduledDate: row.scheduledDate.toISOString().slice(0, 10),
      timeSlot: row.timeSlot,
      buyerName: row.buyerName,
      buyerPhone: row.buyerPhone,
      note: row.note,
      declineReason: row.declineReason,
      cancellationReason: row.cancellationReason,
      cancelledBy: row.cancelledBy,
      confirmedAt: row.confirmedAt?.toISOString() ?? null,
      completedAt: row.completedAt?.toISOString() ?? null,
      cancelledAt: row.status === 'CANCELLED' ? row.updatedAt.toISOString() : null,
      createdAt: row.createdAt.toISOString(),
      listing: {
        id: row.listing.id,
        title: row.listing.title,
        status: row.listing.status,
        askingPrice: Number(row.listing.askingPrice),
        manufacturingYear: row.listing.manufacturingYear,
        primaryImageUrl: primaryKey ? this.storage.getUrl(primaryKey) : null,
        provinceName: row.listing.province.name,
      },
      seller: {
        id: row.seller.id,
        name: row.seller.sellerProfile?.showroomName ?? row.seller.fullName,
        sellerType: row.seller.sellerProfile?.sellerType ?? 'INDIVIDUAL',
        phone: row.seller.phone,
        showroomAddress: row.seller.sellerProfile?.showroomAddress ?? null,
      },
    };
  }
}
