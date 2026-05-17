// 1. Importamos la función withCors
import { withCors } from '../common/cors';
import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { dynamo } from '../lib/dynamodb';
import { PutCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import { badRequest, ok, serverError } from '../lib/response';
import { User } from '../types/user';
import * as bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';

// 2. Quitamos el export y renombramos la función
const registerHandler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
    try {
        // 1. Extraemos los datos del body
        const body = event.body ? JSON.parse(event.body) : {};
        const { email, password, name, role = 'buyer' } = body;

        // 2. Validamos que no falten datos
        if (!email || !password || !name) {
            return badRequest('El email, password y name son requeridos.');
        }

        const tableName = process.env.USERS_TABLE;

        // 3. Verificamos si el email ya existe en la base de datos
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

        // 4. Hasheamos la contraseña y creamos el objeto usuario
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

        // 5. Guardamos en DynamoDB
        await dynamo.send(new PutCommand({
            TableName: tableName,
            Item: user
        }));

        // 6. Quitamos la contraseña antes de devolver el usuario al Frontend
        const { password: _, ...userPublic } = user;

        return ok({ message: "Usuario creado", user: userPublic });

    } catch (error) {
        console.error("Error al registrar el usuario:", error);
        return serverError("Error interno al registrar el usuario");
    }
};

// 3. Exportamos la función envuelta con CORS
export const register = withCors(registerHandler);