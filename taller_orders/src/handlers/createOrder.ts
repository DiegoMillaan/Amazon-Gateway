import { withCors } from '../common/cors';
import * as crypto from 'crypto';
import { dynamo } from '../lib/dynamodb';
import { PutCommand } from '@aws-sdk/lib-dynamodb';
import { badRequest, created, internalError } from '../lib/response';
import { invokeLambda } from '../lib/lambdaInvoke';
import { Order, OrderItem } from '../types/order';

const createOrderHandler = async (event: any) => {
    try {
        const userId = event.requestContext?.authorizer?.userId;
        const body = event.body ? JSON.parse(event.body) : {};
        const items = body.items || [];

        if (!items || items.length === 0) return badRequest('Items requeridos para la orden');

        let total = 0;
        const resolvedItems: OrderItem[] = [];

        for (const item of items) {
            if (!item.productId || !item.quantity || item.quantity <= 0) {
                return badRequest('Items inválidos');
            }

            const productResponse = await invokeLambda('taller-products-local-getProduct', null, { id: item.productId });
            
            if (!productResponse || productResponse.statusCode !== 200) {
                return badRequest(`El producto ${item.productId} no existe`);
            }

            const productData = JSON.parse(productResponse.body);
            
            if (productData.stock < item.quantity) {
                return badRequest(`Stock insuficiente para el producto ${productData.name}`);
            }

            const stockUpdate = await invokeLambda('taller-products-local-updateStock', { quantity: item.quantity }, { id: item.productId });
            
            if (!stockUpdate || stockUpdate.statusCode !== 200) {
                return internalError('No se pudo reservar el stock');
            }

            resolvedItems.push({
                productId: item.productId,
                quantity: item.quantity,
                price: productData.price
            });
            total += (productData.price * item.quantity);
        }

        const newOrder: Order = {
            orderId: crypto.randomUUID(),
            userId: userId,
            items: resolvedItems,
            total: total,
            status: 'pending',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        await dynamo.send(new PutCommand({
            TableName: process.env.ORDERS_TABLE,
            Item: newOrder
        }));

        await dynamo.send(new PutCommand({
            TableName: process.env.ORDERS_TABLE,
            Item: newOrder
        }));

        try {
            await invokeLambda(`taller-notify-prod-notifyPurchase`, { 
                userId: userId, 
                orderId: newOrder.orderId 
            });
            console.log("Notificación enviada con éxito al usuario:", userId);
        } catch (notifyError) {
            console.error("Error al intentar enviar la notificación:", notifyError);
        }
        return created({ message: "Orden creada", order: newOrder });
    } catch (error) {
        return internalError('Error al crear la orden');
    }
};

export const createOrder = withCors(createOrderHandler);