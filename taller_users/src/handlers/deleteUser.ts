// 1. Importamos la función withCors
import { withCors } from '../common/cors';
import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { dynamo } from '../lib/dynamodb';
import { GetCommand, DeleteCommand } from '@aws-sdk/lib-dynamodb';
import { badRequest, notFound, ok, internalError } from '../lib/response';

// 2. Quitamos el export y renombramos la función
const deleteUserHandler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
    try {
        const id = event.pathParameters?.id;
        const callerId = event.requestContext?.authorizer?.userId;

        if (callerId !== id) {
            return badRequest('Solo puedes borrar a tu propio usuario');
        }

        // Comprobamos que el usuario exista
        const result = await dynamo.send(new GetCommand({
            TableName: process.env.USERS_TABLE,
            Key: { userId: id }
        }));

        if (!result.Item) {
            return notFound('Usuario no encontrado');
        }

        // Borramos el registro
        await dynamo.send(new DeleteCommand({
            TableName: process.env.USERS_TABLE,
            Key: { userId: id }
        }));

        return ok({ message: "Usuario borrado exitosamente" });

    } catch (error) {
        console.error("Error en deleteUser:", error);
        return internalError("Internal server error");
    }
};

// 3. Exportamos la función envuelta con CORS
export const deleteUser = withCors(deleteUserHandler);