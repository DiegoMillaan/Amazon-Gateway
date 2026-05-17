// 1. Importamos la función withCors
import { withCors } from '../common/cors';
import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { dynamo } from '../lib/dynamodb';
import { GetCommand } from '@aws-sdk/lib-dynamodb';
import { notFound, ok, internalError } from '../lib/response';

// 2. Quitamos el export y renombramos la función
const getUserHandler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
    try {
        // Sacamos el ID de la URL
        const id = event.pathParameters?.id;

        if (!id) {
            return notFound('Usuario no encontrado');
        }

        // Buscamos el usuario en DynamoDB
        const result = await dynamo.send(new GetCommand({
            TableName: process.env.USERS_TABLE,
            Key: { userId: id }
        }));

        if (!result.Item) {
            return notFound('Usuario no encontrado en la base de datos');
        }

        // Quitamos la contraseña por seguridad
        const { password, ...userPublic } = result.Item;

        return ok({ user: userPublic });

    } catch (error) {
        console.error("Error en getUser:", error);
        return internalError("Internal server error");
    }
};

// 3. Exportamos la función envuelta con CORS
export const getUser = withCors(getUserHandler);