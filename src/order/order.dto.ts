import { Type } from 'class-transformer';
import { IsArray, IsEnum, IsInt, IsPositive, ValidateNested, Min } from 'class-validator';

export enum OrderStatus {
    PENDING = 'pending',
    COMPLETED = 'completed',
    CANCELLED = 'cancelled',
    FAILED = 'failed',
}

export class CreateOrderDetailDto {
    @IsInt()
    @IsPositive()
    productOptionId: number;

    @IsInt()
    @Min(0)
    qty: number;
}

export class CreateOrderDto {
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => CreateOrderDetailDto)
    details: CreateOrderDetailDto[];
}

export class FindOrderDetailDto {
    @IsInt()
    id: number;

    @IsInt()
    orderId: number;

    @IsInt()
    productOptionId: number;

    @IsInt()
    @Min(0)
    qty: number;

    @IsInt()
    @Min(0)
    unitPrice: number;
}

export class FindOrderDto {
    @IsInt()
    id: number;

    @IsEnum(OrderStatus)
    status: OrderStatus;

    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => FindOrderDetailDto)
    details: FindOrderDetailDto[];
}