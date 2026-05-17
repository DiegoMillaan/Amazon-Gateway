// 1. Importamos la función withCors
import { withCors } from '../common/cors';
import { dynamo } from '../lib/dynamodb';
import { GetCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { badRequest, forbidden, notFound, ok, internalError } from '../lib/response';

// 2. Quitamos el export y renombramos la función
const confirmOrderHandler = async (event: any) => {
    try {
        const orderId = event.pathParameters?.id;
        const callerRole = event.requestContext?.authorizer?.role;

        // Solo vendedores pueden confirmar
        if (callerRole !== 'seller') return forbidden('Solo los vendedores pueden confirmar órdenes');

        const result = await dynamo.send(new GetCommand({
            TableName: process.env.ORDERS_TABLE,
            Key: { orderId }
        }));

        if (!result.Item) return notFound('Orden no encontrada');
        if (result.Item.status !== 'pending') return badRequest(`No se puede confirmar una orden con estatus ${result.Item.status}`);

        await dynamo.send(new UpdateCommand({
            TableName: process.env.ORDERS_TABLE,
            Key: { orderId },
            UpdateExpression: 'set #st = :status, updatedAt = :updatedAt',
            ExpressionAttributeNames: { '#st': 'status' },
            ExpressionAttributeValues: {
                ':status': 'confirmed',
                ':updatedAt': new Date().toISOString()
            }
        }));

        return ok({ message: 'Orden confirmada exitosamente' });
    } catch (error) {
        return internalError('Error interno');
    }
};

// 3. Exportamos la función envuelta con CORS
export const confirmOrder = withCors(confirmOrderHandler);