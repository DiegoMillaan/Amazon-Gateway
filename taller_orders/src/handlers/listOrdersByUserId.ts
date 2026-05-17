// 1. Importamos la función withCors
import { withCors } from '../common/cors';
import { dynamo } from '../lib/dynamodb';
import { QueryCommand } from '@aws-sdk/lib-dynamodb';
import { forbidden, ok, internalError } from '../lib/response';

// 2. Quitamos el export y renombramos la función
const listOrdersByUserIdHandler = async (event: any) => {
    try {
        const userId = event.pathParameters?.userId;
        const callerId = event.requestContext?.authorizer?.userId;

        if (userId !== callerId) return forbidden('Solo puedes listar tus propias órdenes');

        const result = await dynamo.send(new QueryCommand({
            TableName: process.env.ORDERS_TABLE,
            IndexName: 'userOrdersIndex',
            KeyConditionExpression: 'userId = :userId',
            ExpressionAttributeValues: { ':userId': userId }
        }));

        return ok({ orders: result.Items || [] });
    } catch (error) {
        return internalError('Error interno');
    }
};

// 3. Exportamos la función envuelta con CORS
export const listOrdersByUserId = withCors(listOrdersByUserIdHandler);