import { withCors } from '../common/cors';
import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { dynamo } from '../lib/dynamodb';
import { PutCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import { badRequest, ok, serverError } from '../lib/response';
import { User } from '../types/user';
import * as bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';

const registerHandler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
    try {
        const body = event.body ? JSON.parse(event.body) : {};
        const { email, password, name, role = 'buyer' } = body;

        if (!email || !password || !name) {
            return badRequest('El email, password y name son requeridos.');
        }

        const tableName = process.env.USERS_TABLE;

        const { Items } = await dynamo.send(new QueryCommand({
            TableName: tableName,
            IndexName: 'emailIndex',
            KeyConditionExpression: 'email = :email',
            ExpressionAttributeValues: {
                ':email': email
            }
        }));

        if (Items && Items.length > 0) {
            return badRequest('El email ya se encuentra registrado.');
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const date = new Date().toISOString();

        const user: User = {
            userId: uuidv4(),
            email,
            password: hashedPassword,
            name,
            role,
            createdAt: date,
            updatedAt: date
        };

        await dynamo.send(new PutCommand({
            TableName: tableName,
            Item: user
        }));

        const { password: _, ...userPublic } = user;

        return ok({ message: "Usuario creado", user: userPublic });

    } catch (error) {
        console.error("Error al registrar el usuario:", error);
        return serverError("Error interno al registrar el usuario");
    }
};

export const register = withCors(registerHandler);