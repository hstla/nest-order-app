import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateOrderDto, FindOrderDto, OrderStatus } from './order.dto';
import { PaymentService } from './payment.service';

const MAX_RETRIES = 3;
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

type DecreasedOption = {
    productOptionId: number;
    unitPrice: number;
    qty: number;
};

@Injectable()
export class OrderService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly paymentService: PaymentService,
    ) {}

    /**
     * 재고 차감 (낙관적 락)
     */
    private async decreaseStock(
        tx: any,
        productOptionId: number,
        qty: number
    ): Promise<DecreasedOption> {
        const option = await tx.productOption.findUnique({
            where: { id: productOptionId },
        });

        if (!option) {
            throw new Error(`상품 옵션 없음: ${productOptionId}`);
        }

        if (option.stock < qty) {
            throw new Error(
                `재고 부족: ${productOptionId} (요청: ${qty}, 재고: ${option.stock})`
            );
        }

        const updated = await tx.productOption.updateMany({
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
            throw new Error("동시성 충돌");
        }

        return {
            productOptionId: option.id,
            unitPrice: option.price,
            qty,
        };
    }

    /**
     * 주문 생성
     */
    async createOrder(data: CreateOrderDto) {
        let lastError: Error | undefined;

        for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
            try {
                const orderCreated = await this.prisma.$transaction(async (tx) => {
                    const order = await tx.order.create({
                        data: { status: "pending" },
                    });

                    let totalAmount = 0;

                    for (const detail of data.details) {
                        const decreasedOption = await this.decreaseStock(
                            tx,
                            detail.productOptionId,
                            detail.qty
                        );

                        await tx.orderDetail.create({
                            data: {
                                orderId: order.id,
                                productOptionId: decreasedOption.productOptionId,
                                qty: decreasedOption.qty,
                                unitPrice: decreasedOption.unitPrice,
                            },
                        });

                        totalAmount += decreasedOption.unitPrice * decreasedOption.qty;
                    }

                    return { order, totalAmount };
                });

                console.log(`[Order] 주문 생성 완료: orderId=${orderCreated.order.id}`);

                const paymentResult = await this.paymentService.processPayment(
                    orderCreated.order.id,
                    orderCreated.totalAmount
                );

                if (paymentResult.success) {
                    await this.prisma.order.update({
                        where: { id: orderCreated.order.id },
                        data: { status: "completed" },
                    });
                    console.log(`[Order] 주문 완료: orderId=${orderCreated.order.id}`);

                    return {
                        ...orderCreated.order,
                        status: "completed" as OrderStatus,
                    };
                } else {
                    await this.cancelOrder(orderCreated.order.id, data.details);
                    throw new Error(`결제 실패: ${paymentResult.errorMessage}`);
                }

            } catch (error) {
                lastError = error as Error;

                if (!lastError.message.includes("동시성 충돌")) {
                    throw lastError;
                }

                if (attempt === MAX_RETRIES) {
                    throw new Error(
                        `동시성 충돌로 주문 생성 실패 (${MAX_RETRIES}회 재시도 완료)`
                    );
                }

                const delay = Math.pow(2, attempt - 1) * 50;
                console.log(
                    `동시성 충돌 발생, ${attempt}회 재시도 후 대기... (${delay}ms)`
                );
                await sleep(delay);
            }
        }

        throw lastError ?? new Error("주문 생성 실패 (예상하지 못한 오류)");
    }

    /**
     * 주문 취소 + 재고 복구
     */
    private async cancelOrder(
        orderId: number,
        details: Array<{ productOptionId: number; qty: number }>
    ) {
        await this.prisma.$transaction(async (tx) => {
            await tx.order.update({
                where: { id: orderId },
                data: { status: "failed" },
            });

            for (const detail of details) {
                await tx.productOption.update({
                    where: { id: detail.productOptionId },
                    data: {
                        stock: { increment: detail.qty },
                    },
                });
            }

            console.log(`[Order] 주문 취소 및 재고 복구 완료: orderId=${orderId}`);
        });
    }

    /**
     * 주문 조회
     */
    async findOrderById(id: number): Promise<FindOrderDto> {
        console.log(`[Order] 주문 조회: id=${id}`);
        const order = await this.prisma.order.findUnique({
            where: { id },
        });

        if (!order) {
            throw new Error(`주문 없음: ${id}`);
        }

        const details = await this.prisma.orderDetail.findMany({
            where: { orderId: id },
        });

        return {
            id: order.id,
            status: order.status as OrderStatus,
            details: details.map(detail => ({
                id: detail.id,
                orderId: detail.orderId,
                productOptionId: detail.productOptionId,
                qty: detail.qty,
                unitPrice: detail.unitPrice,
            })),
        };
    }
}