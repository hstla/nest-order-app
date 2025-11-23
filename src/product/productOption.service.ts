import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

export type DecreasedOption = {
    productOptionId: number;
    unitPrice: number;
    qty: number;
};

@Injectable()
export class ProductOptionService {
    constructor(private readonly prisma: PrismaService) {}

    /**
     * 재고 차감 (낙관적 락)
     * @returns 차감된 상품 옵션 정보
     * @throws 상품 없음 / 재고 부족 / 동시성 충돌
     */
    async decreaseStock(
        productOptionId: number,
        qty: number,
        tx?: PrismaService, // 선택적으로 트랜잭션을 전달 가능
    ): Promise<DecreasedOption> {
        const client = tx ?? this.prisma;

        const option = await client.productOption.findUnique({
        where: { id: productOptionId },
        });

        if (!option) {
        throw new Error(`상품 옵션 없음: ${productOptionId}`);
        }

        if (option.stock < qty) {
        throw new Error(
            `재고 부족: ${productOptionId} (요청: ${qty}, 재고: ${option.stock})`,
        );
        }

        // 낙관적 락
        const updated = await client.productOption.updateMany({
        where: {
            id: productOptionId,
            version: option.version,
        },
        data: {
            stock: { decrement: qty },
            version: { increment: 1 },
        },
        });

        if (updated.count === 0) {
        throw new Error('동시성 충돌');
        }

        return {
        productOptionId: option.id,
        unitPrice: option.price,
        qty,
        };
    }
}
