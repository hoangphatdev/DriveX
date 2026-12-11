import { IsUUID } from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';

export class WishlistQueryDto extends PaginationQueryDto {}

export class AddWishlistDto {
  @IsUUID('4')
  listingId!: string;
}
