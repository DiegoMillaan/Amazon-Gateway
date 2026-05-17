// 1. Importamos la función withCors
import { withCors } from '../common/cors';
import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { dynamo } from '../lib/dynamodb';
import { GetCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { badRequest, notFound, ok, internalError } from '../lib/response';

// 2. Quitamos el export y renombramos la función
const updateUserHandler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
    try {
        const id = event.pathParameters?.id;
        
        // Obtenemos quién está haciendo la petición desde el token (inyectado por el Authorizer)
        const callerId = event.requestContext?.authorizer?.userId;

        if (callerId !== id) {
            return badRequest('Solo puedes actualizar a tu propio usuario');
        }

        const body = event.body ? JSON.parse(event.body) : {};
        const { name } = body;

        if (!name) {
            return badRequest('El nombre es requerido');
        }

        // Comprobamos que el usuario exista
        const result = await dynamo.send(new GetCommand({
            TableName: process.env.USERS_TABLE,
            Key: { userId: id }
        }));

        if (!result.Item) {
            return notFound('Usuario no encontrado');
        }

        const updatedAt = new Date().toISOString();

        // Actualizamos el registro
        await dynamo.send(new UpdateCommand({
            TableName: process.env.USERS_TABLE,
            Key: { userId: id },
            UpdateExpression: 'set #n = :name, updatedAt = :updatedAt',
            ExpressionAttributeNames: { '#n': 'name' }, // Usamos #n porque 'name' es palabra reservada en DynamoDB
            ExpressionAttributeValues: {
                ':name': name,
                ':updatedAt': updatedAt
            }
        }));

        return ok({ message: "Usuario actualizado exitosamente" });

    } catch (error) {
        console.error("Error en updateUser:", error);
        return internalError("Internal server error");
    }
};

// 3. Exportamos la función envuelta con CORS
export const updateUser = withCors(updateUserHandler);