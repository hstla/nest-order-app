import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateProductDto } from './product.dto';

@Injectable()
export class ProductService {
  constructor(private readonly prisma: PrismaService) {}

  async createWithOptions(data: CreateProductDto) {
    console.log('상품 생성 시작');
    return this.prisma.$transaction(async (tx) => {
      const product = await tx.product.create({
        data: { name: data.name },
      });

      const options = await Promise.all(
        data.options.map((option) =>
          tx.productOption.create({
            data: {
              productId: product.id,
              price: option.price,
              stock: option.stock,
              version: 0,
            },
          }),
        ),
      );

      return { ...product, options };
    });
  }

  async getProducts() {
    console.log('상품 전체 조회 시작');
    const products = await this.prisma.product.findMany();
  
    const productOptions = await this.prisma.productOption.findMany({
      where: {
        productId: { in: products.map((p) => p.id) },
      },
    });
  
    return products.map((product) => ({
      ...product,
      options: productOptions.filter((o) => o.productId === product.id),
    }));
  }
}