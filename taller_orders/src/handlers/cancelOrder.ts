// 1. Importamos la función withCors
import { withCors } from '../common/cors';
import { dynamo } from '../lib/dynamodb';
import { GetCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { badRequest, notFound, ok, internalError } from '../lib/response';

// 2. Quitamos el export y renombramos la función
const cancelOrderHandler = async (event: any) => {
    try {
        const orderId = event.pathParameters?.id;

        const result = await dynamo.send(new GetCommand({
            TableName: process.env.ORDERS_TABLE,
            Key: { orderId }
        }));

        if (!result.Item) return notFound('Orden no encontrada');
        if (result.Item.status !== 'pending') return badRequest('Solo se pueden cancelar órdenes pendientes');

        await dynamo.send(new UpdateCommand({
            TableName: process.env.ORDERS_TABLE,
            Key: { orderId },
            UpdateExpression: 'set #st = :status, updatedAt = :updatedAt',
            ExpressionAttributeNames: { '#st': 'status' },
            ExpressionAttributeValues: {
                ':status': 'canceled',
                ':updatedAt': new Date().toISOString()
            }
        }));

        return ok({ message: 'Orden cancelada exitosamente' });
    } catch (error) {
        return internalError('Error interno');
    }
};

// 3. Exportamos la función envuelta con CORS
export const cancelOrder = withCors(cancelOrderHandler);