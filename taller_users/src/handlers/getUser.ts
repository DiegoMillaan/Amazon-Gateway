import { withCors } from '../common/cors';
import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { dynamo } from '../lib/dynamodb';
import { GetCommand } from '@aws-sdk/lib-dynamodb';
import { notFound, ok, internalError } from '../lib/response';

const getUserHandler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
    try {
        const id = event.pathParameters?.id;

        if (!id) {
            return notFound('Usuario no encontrado');
        }

        const result = await dynamo.send(new GetCommand({
            TableName: process.env.USERS_TABLE,
            Key: { userId: id }
        }));

        if (!result.Item) {
            return notFound('Usuario no encontrado en la base de datos');
        }

        const { password, ...userPublic } = result.Item;

        return ok({ user: userPublic });

    } catch (error) {
        console.error("Error en getUser:", error);
        return internalError("Internal server error");
    }
};

export const getUser = withCors(getUserHandler);