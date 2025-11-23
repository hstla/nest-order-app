import { Type } from 'class-transformer';
import { IsArray, IsInt, IsNotEmpty, Min, Max, ValidateNested } from 'class-validator';

export class CreateProductOptionDto {
    @IsInt()
    @Min(1)
    price: number;

    @IsInt()
    @Min(1)
    stock: number;
}

export class CreateProductDto {
    @IsNotEmpty()
    @Max(50)
    name: string;

    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => CreateProductOptionDto)
    options: CreateProductOptionDto[];
}
