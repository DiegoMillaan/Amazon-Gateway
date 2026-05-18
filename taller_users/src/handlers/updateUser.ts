import { withCors } from '../common/cors';
import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { dynamo } from '../lib/dynamodb';
import { GetCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { badRequest, notFound, ok, internalError } from '../lib/response';

const updateUserHandler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
    try {
        const id = event.pathParameters?.id;
        
        const callerId = event.requestContext?.authorizer?.userId;

        if (callerId !== id) {
            return badRequest('Solo puedes actualizar a tu propio usuario');
        }

        const body = event.body ? JSON.parse(event.body) : {};
        const { name } = body;

        if (!name) {
            return badRequest('El nombre es requerido');
        }

        const result = await dynamo.send(new GetCommand({
            TableName: process.env.USERS_TABLE,
            Key: { userId: id }
        }));

        if (!result.Item) {
            return notFound('Usuario no encontrado');
        }

        const updatedAt = new Date().toISOString();

        await dynamo.send(new UpdateCommand({
            TableName: process.env.USERS_TABLE,
            Key: { userId: id },
            UpdateExpression: 'set #n = :name, updatedAt = :updatedAt',
            ExpressionAttributeNames: { '#n': 'name' },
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

export const updateUser = withCors(updateUserHandler);