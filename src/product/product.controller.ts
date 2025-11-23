import { Body, Controller, Get, Post } from '@nestjs/common';
import { ProductService } from './product.service';
import { CreateProductDto } from './product.dto';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

@ApiTags('products')
@Controller('/api/products')
export class ProductController {
  constructor(private readonly productService: ProductService) {}

  @Post()
  @ApiOperation({ summary: '상품 생성' })
  @ApiResponse({ status: 201, description: '상품이 생성되었습니다' })
  create(@Body() dto: CreateProductDto) {
    return this.productService.createWithOptions(dto);
  }

  @Get()
  @ApiOperation({ summary: '전체 상품 조회' })
  @ApiResponse({ status: 200, description: '상품 목록' })
  findAll() {
    return this.productService.getProducts();
  }
}