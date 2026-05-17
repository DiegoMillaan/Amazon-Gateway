// 1. Importamos la función withCors
import { withCors } from '../common/cors';
import { dynamo } from '../lib/dynamodb';
import { GetCommand } from '@aws-sdk/lib-dynamodb';
import { forbidden, notFound, ok, internalError } from '../lib/response';

// 2. Quitamos el export y renombramos la función
const getOrderHandler = async (event: any) => {
    try {
        const orderId = event.pathParameters?.id;
        const callerId = event.requestContext?.authorizer?.userId;

        if (!orderId) return notFound('Order ID requerido');

        const result = await dynamo.send(new GetCommand({
            TableName: process.env.ORDERS_TABLE,
            Key: { orderId: orderId }
        }));

        if (!result.Item) return notFound('Orden no encontrada');
        if (result.Item.userId !== callerId) return forbidden('Solo puedes ver tus propias órdenes');

        return ok(result.Item);
    } catch (error) {
        return internalError('Error interno');
    }
};

// 3. Exportamos la función envuelta con CORS
export const getOrder = withCors(getOrderHandler);