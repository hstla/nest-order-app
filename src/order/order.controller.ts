import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { OrderService } from './order.service';
import { CreateOrderDto } from './order.dto';
import { ApiBody, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

@ApiTags('orders')
@Controller('/api/orders')
export class OrderController {
    constructor(private readonly service: OrderService) {}

    @Post()
    @ApiOperation({ summary: '주문 생성', description: '새로운 주문을 생성합니다' })
    @ApiBody({ type: CreateOrderDto })
    @ApiResponse({ 
        status: 201, 
        description: '주문이 성공적으로 생성되었습니다',
    })
    async create(@Body() dto: CreateOrderDto) {
        return this.service.createOrder(dto);
    }

    @Get(':id')
    @ApiOperation({ summary: '주문 조회', description: 'ID로 주문을 조회합니다' })
    @ApiParam({ name: 'id', description: '주문 ID', type: Number })
    @ApiResponse({ 
        status: 200, 
        description: '주문 정보를 반환합니다',
    })
    async findOne(@Param('id') id: string) {
        const orderId = Number(id);
        if (isNaN(orderId) || orderId <= 0) throw new Error('Invalid order ID');

        return this.service.findOrderById(orderId);
    }
}