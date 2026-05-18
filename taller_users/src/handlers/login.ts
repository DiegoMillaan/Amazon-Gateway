import { withCors } from '../common/cors';
import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { dynamo } from '../lib/dynamodb';
import { QueryCommand, PutCommand } from '@aws-sdk/lib-dynamodb';
import { badRequest, unauthorized, ok, internalError } from '../lib/response';
import * as bcrypt from 'bcryptjs';
import { generateAccessToken, generateRefreshToken } from '../lib/jwt';

const loginHandler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
    try {
        const body = event.body ? JSON.parse(event.body) : {};
        const { email, password } = body;

        if (!email || !password) {
            return badRequest('El email y password son requeridos');
        }

        const { Items } = await dynamo.send(new QueryCommand({
            TableName: process.env.USERS_TABLE,
            IndexName: 'emailIndex',
            KeyConditionExpression: 'email = :email',
            ExpressionAttributeValues: { ':email': email }
        }));

        const user = Items ? Items[0] : null;

        if (!user) {
            return unauthorized('Credenciales inválidas');
        }

        const isValidPassword = await bcrypt.compare(password, user.password);
        if (!isValidPassword) {
            return unauthorized('Credenciales inválidas');
        }

        const payload = { userId: user.userId, email: user.email, role: user.role };
        const accessToken = generateAccessToken(payload);
        const refreshToken = generateRefreshToken(payload);
        const expiresAt = Math.floor(Date.now() / 1000) + (7 * 24 * 60 * 60);

        await dynamo.send(new PutCommand({
            TableName: process.env.REFRESH_TOKENS_TABLE,
            Item: {
                token: refreshToken,
                userId: user.userId,
                expiresAt: expiresAt
            }
        }));

        return ok({ message: "Login exitoso", accessToken, refreshToken });

    } catch (error) {
        console.error("Error en login:", error);
        return internalError("Internal server error");
    }
};

export const login = withCors(loginHandler);